import type {
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTable,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { acosBinary64, atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { holdsLineTurn } from "../model-runtime/holdsLineTurn";
import { lineTransmission } from "../model-runtime/lineTransmission";
import { axis, compose } from "../rigid-transforms/transform";
import { DEG2RAD, prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, addScaled, cross, dot, length, scale, subtract } from "../vectors/vector3";
import type { IPartLineSpec } from "./IPartLineSpec";

interface ILink {
  readonly parent: string | null;
  readonly joint?: {
    readonly kind: "hinge" | "slide" | "ball";
    readonly range: readonly [number, number] | null;
    readonly home: number;
  };
}

interface IPin {
  readonly pivot: IAutoMovieVector3;
  readonly angle: (at: number) => number;
  readonly turn: ReturnType<typeof prepareAxisAngle>;
}

interface IPosition {
  readonly travel: number;
  readonly angle: number;
  readonly span: IAutoMovieVector3;
  /** Product of the projected radii of the arm and anchor, square metres. */
  readonly extent: number;

  /** How fast the length of the span changes with the angle, metres. */
  readonly lever: number;
}

/**
 * Keep the line from a translating anchor to a revolving chain within its own radius.
 *
 * Every row keeps the resting span, which may differ from the stated length by less than the
 * radius. Between two rows both the length and the turn of the hinge are bounded.
 */
export function tensionPartLine(
  line: IPartLineSpec,
  leader: string | undefined,
  follower: string | undefined,
  links: ReadonlyMap<string, ILink>,
  frames: ReadonlyMap<string, IAutoMovieTransform>,
  couplings: readonly IAutoMovieRigCoupling[],
): IAutoMovieRigCouplingTable {
  if (!leader || !follower) throw new RangeError("A taut line needs both local joins");
  const slide = links.get(leader);
  const hinge = links.get(follower);
  if (slide?.joint?.kind !== "slide" || !slide.joint.range || slide.joint.range[0] !== 0 ||
      slide.joint.home !== 0 || slide.joint.range[1] <= 0 ||
      hinge?.joint?.kind !== "hinge" || hinge.joint.home !== 0 || slide.parent !== hinge.parent)
    throw new RangeError("A taut line needs a slide from zero and a hinge on the same support");
  if (line.through?.length || line.hangs?.length)
    throw new RangeError("A taut line needs a direct span");
  const travel = slide.joint.range[1];
  const radius = line.section ? line.section.thickness / 2 : line.radius;
  if (radius === null || radius <= 0) throw new RangeError("A taut line needs a positive radius");
  const base = line.from.link === leader ? line.from : line.to;
  const end = line.from.link === leader ? line.to : line.from;
  if (base.link !== leader) throw new RangeError("The slide must carry one line end");
  const pivot = frames.get(follower)!;
  const normal = axis(pivot, "y");
  const direction = axis(frames.get(leader)!, "y");
  const start = subtract(place(base), pivot.translation);
  const arm = subtract(place(end), pivot.translation);
  const rest = subtract(start, arm);
  const kept = length(rest);
  const target = line.length ?? kept;
  if (target <= 0 || Math.abs(kept - target) >= radius)
    throw new RangeError("The resting span must agree with the line length");
  const pins: IPin[] = [];
  const knots: Set<number> = new Set([travel]);
  let reach = 0;
  let tip = arm;
  for (let id: string | null = end.link; id !== follower;) {
    const link: ILink | undefined = id === null ? undefined : links.get(id);
    if (!link || id === null) throw new RangeError("The hinge must carry the other line end");
    if (link.joint) {
      const row = couplings.find((c): c is IAutoMovieRigCouplingTable =>
        c.type === "table" && c.follower.of === id && c.leader.of === leader);
      if (!row || row.repeats || link.joint.kind !== "hinge" || link.joint.home !== 0)
        throw new RangeError("Each intermediate hinge must follow the same slide");
      const frame = frames.get(id)!;
      const position = subtract(frame.translation, pivot.translation);
      reach += length(subtract(tip, position));
      tip = position;
      const angle = prepareInterpolateCoupling(
        row.rows.map((r) => r.leader), row.rows.map((r) => r.follower),
      );
      if (angle(0) !== 0) throw new RangeError("The chain must start in its resting pose");
      for (const r of row.rows) if (r.leader > 0 && r.leader < travel) knots.add(r.leader);
      pins.push({ pivot: position, angle, turn: prepareAxisAngle(axis(frame, "y")) });
    }
    id = link.parent;
  }
  reach += length(tip);
  const range = hinge.joint.range;
  const transverse = dot(cross(normal, arm), start);
  const turn = prepareAxisAngle(normal);
  const rows: IAutoMovieRigCouplingTable.IRow[] = [];
  if (!pins.length && transverse !== 0) {
    const rigid = lineTransmission(normal, arm, start, direction, travel, radius, target);
    for (const row of rigid.rows) append(row.leader, row.follower);
  } else {
    // The two circle intersections coincide at a straight resting span.
    // Select the branch through rest using the initial transverse motion.
    const branch = Math.sign(transverse || dot(cross(normal, arm), direction));
    if (branch === 0) throw new RangeError("A taut line needs a distinct turning direction");
    append(0, 0);
    let left: IPosition = {
      travel: 0, angle: 0, span: rest, lever: Math.abs(transverse) / kept,
      extent: hypotBinary64(dot(subtract(arm, scale(normal, dot(normal, arm))), start), transverse),
    };
    for (const knot of [...knots].sort((a, b) => a - b)) {
      const right = position(knot, branch);
      divide(left, right, branch);
      left = right;
    }
  }
  return { type: "table", id: line.partId + "#tension", leader: { of: leader }, follower: { of: follower }, rows };

  function place(anchor: IPartLineSpec.IAnchor): IAutoMovieVector3 {
    const frame = compose(frames.get(anchor.link)!, anchor.portFrame);
    if (!anchor.offset) return frame.translation;
    const [x, y, z] = anchor.offset;
    return add(frame.translation, rotateVector(frame.rotation, { x, y, z }));
  }

  function append(at: number, angle: number): void {
    if (range && (angle < range[0] || angle > range[1]))
      throw new RangeError("Tension would carry the hinge outside its travel");
    rows.push({ leader: at, follower: angle });
  }

  function position(at: number, branch: number): IPosition {
    let local = arm;
    for (const pin of pins)
      local = add(pin.pivot, rotateVector(pin.turn(pin.angle(at)), subtract(local, pin.pivot)));
    const pull = addScaled(start, direction, at);
    const axial = scale(normal, dot(normal, local));
    const u = subtract(local, axial);
    const v = cross(normal, u);
    const offset = subtract(pull, axial);
    const a = dot(u, offset);
    const b = dot(v, offset);
    const extent = hypotBinary64(a, b);
    const phase = (dot(u, u) + dot(offset, offset) - kept * kept) / 2;
    if (extent <= 0 || Math.abs(phase) > extent)
      throw new RangeError("The chain cannot reach the moving line end");
    let angle = (atan2Binary64(b, a) - branch * acosBinary64(phase / extent)) / DEG2RAD;
    if (angle > 180) angle -= 360;
    if (angle < -180) angle += 360;
    const tip = rotateVector(turn(angle), local);
    const span = subtract(pull, tip);
    return {
      travel: at, angle, span, extent,
      lever: Math.abs(dot(cross(normal, tip), span)) / length(span),
    };
  }

  function divide(left: IPosition, right: IPosition, branch: number): void {
    // On a table interval each pin angle is affine. Differentiating a
    // product of rotations twice bounds the displacement from its chord
    // by chain length times the squared sum of absolute turns divided by 8.
    const swing = Math.abs(right.angle - left.angle);
    let sweep = swing;
    for (const pin of pins) sweep += Math.abs(pin.angle(right.travel) - pin.angle(left.travel));
    sweep *= DEG2RAD;
    const error = reach * sweep * sweep / 8;
    const chord = subtract(right.span, left.span);
    const square = dot(chord, chord);
    const t = square === 0 ? 0 : Math.max(0, Math.min(1, -dot(chord, left.span) / square));
    const near = length(addScaled(left.span, chord, t));
    const far = Math.max(length(left.span), length(right.span));
    if (near - error >= target - radius! && far + error <= target + radius! && holdsLineTurn({
      extent: left.extent,
      kept,
      sweep,
      travel: right.travel - left.travel,
      reach,
      lever: Math.max(left.lever, right.lever),
      shortest: near - error,
      miss: Math.max(kept - (near - error), far + error - kept),
    })) {
      append(right.travel, right.angle);
      return;
    }
    const middle = left.travel + (right.travel - left.travel) / 2;
    if (middle <= left.travel || middle >= right.travel || Math.abs(length(right.span) - target) >= radius!)
      throw new RangeError("Cannot certify the line length to its radius and the turn to its limit");
    const mid = position(middle, branch);
    divide(left, mid, branch);
    divide(mid, right, branch);
  }
}
