import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cutAtPartings } from "../frame-moving/cutAtPartings";
import { readsMass } from "../least-work/readsMass";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IRelationSide } from "./IRelationSide";
import { listMovingPieces } from "./listMovingPieces";
import { prepareContactRemainder } from "./prepareContactRemainder";
import { relationBodies } from "./relationBodies";
import { selectMovement } from "./selectMovement";

/** Split a frame's motion once, independently of the contact anchor. */
export function listContactSpans(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  target: IRelationSide,
  byBody?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): readonly IContactSpan[] {
  const { body, bodies, frame, link } = target;
  const group: Int32Array = Int32Array.from(bodies);
  // The bound of a chain counts a link as off all along the entry that names it.
  const moving = group.length ? cutAtPartings(listMovingPieces(staging, pieces, group, byBody)) : [];
  const shifted: number[] = [];
  const clocks = new Map<number, Set<number>>();
  // Held frames use a single pose. A delayed frame carries the source
  // placement cuts onto the clock of the relation.
  function delayed(one: IAutoMovieResolvedFrame, delay: number): void {
    if (one.type !== "derived" || one.rule.type === "held") return;
    const offset: number = one.rule.type === "delayed" ? delay + one.rule.seconds : delay;
    if (one.rule.type === "delayed") {
      let members = clocks.get(offset);
      if (!members) clocks.set(offset, members = new Set());
      for (const member of relationBodies(one.of[0]!)) members.add(member);
      // What a mass carries can change from phase to phase, so every body that it weighs in one of them cuts it.
      if (readsMass(one)) for (const member of target.weighed ?? []) members.add(member);
    }
    for (const child of one.of) delayed(child, offset);
  }
  delayed(frame, 0);
  const joints: IJoint[] = [];
  for (const [delay, members] of clocks) {
    if (!members.size) continue;
    const sources = Int32Array.from(members);
    const delayedPieces = listMovingPieces(staging, pieces, sources, byBody);
    const start: number = interval.start - delay;
    const end: number = interval.end - delay;
    const source = selectMovement(staging, pieces, sources, [], { start, end }, [], delayedPieces);
    for (const at of source.knots)
      if (start < at && at < end) shifted.push(at + delay);
    for (const own of delayedPieces) collect(own, delay, false);
  }
  const { knots } = selectMovement(staging, pieces, group, [], interval, shifted, moving);
  const spans: IContactSpan[] = [];
  // The frame may come back to its starting place and velocity at every
  // look. Keep the unwrapped angles of joints above it and of its holders.
  const placements = new Map<number, { row: IAutoMovieResolvedPieces[]; first: number }>();
  for (const own of moving) {
    collect(own, 0, own.body === body);
    if (target.slides) continue;
    const entry = placements.get(own.body);
    if (entry) entry.row.push(own);
    else placements.set(own.body, { row: [own], first: 0 });
  }
  // Spans arrive in time order. Retire only an expired prefix so that
  // overlaps and instantaneous placements keep the reader's input order.
  function placement(member: number, second: number): IAutoMovieResolvedPieces | undefined {
    const entry = placements.get(member);
    if (!entry) return undefined;
    const { row } = entry;
    for (let i = entry.first; i < row.length; ++i) {
      const own = row[i]!;
      if (holdsAt(own.interval, second, "right")) return own;
      if (i === entry.first && own.interval.end <= second) ++entry.first;
    }
    return undefined;
  }
  function collect(own: IAutoMovieResolvedPieces, delay: number, direct: boolean): void {
    const start: number = own.interval.start + delay;
    const end: number = own.interval.end + delay;
    if (end <= interval.start || start >= interval.end) return;
    const rig = staging.bodies[own.body]!.rig;
    const above: Set<number> = new Set();
    if (direct)
      for (let i = link; i >= 0; i = rig.links[i]!.parent) above.add(i);
    for (const [i, curve] of own.coordinates.entries()) {
      if (!curve) continue;
      const axis = rig.coordinates[i]!;
      if (
        axis.motion === "slide" ||
        axis.motion === "channel" ||
        (above.size &&
        !above.has(axis.link))
      )
        continue;
      joints.push({ start, end, delay, curve });
    }
  }
  joints.sort((a, b) => a.start - b.start);
  const active = new Set<IJoint>();
  let next: number = 0;
  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    while (next < joints.length && joints[next]!.start < end)
      active.add(joints[next++]!);
    let speed: number = 0;
    for (const joint of active) {
      if (joint.end <= stretch.start) active.delete(joint);
      else speed += jointSpeed(joint.curve, joint.delay === 0 ? stretch : {
        start: stretch.start - joint.delay, end: stretch.end - joint.delay,
      });
    }
    const remainder = prepareContactRemainder(staging, placement, target, stretch);
    spans.push({ stretch, speed, remainder });
  }
  return spans;
}

interface IContactSpan {
  readonly stretch: IAutoMovieMotionInterval;
  readonly speed: number;
  readonly remainder: ReturnType<typeof prepareContactRemainder>;
}

interface IJoint extends IAutoMovieMotionInterval {
  /** Add this delay to the joint clock to obtain the contact clock. */
  readonly delay: number;
  readonly curve: IAutoMovieStagedCurve;
}

/** Bound degrees per second by the three Bernstein coefficients of the quadratic rate. */
function jointSpeed(
  curve: IAutoMovieStagedCurve,
  stretch: IAutoMovieMotionInterval,
): number {
  const { times, coefficients, repeats } = curve;
  const { piece, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    stretch.start,
    "right",
    repeats?.count ?? 1,
  );
  if (outside) return 0;
  const offset: number = 4 * piece;
  const length: number = stretch.end - stretch.start;
  const first: number = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, seconds);
  const control: number = first +
    length * (coefficients[offset +
    2]! +
    3 * seconds * coefficients[offset +
    3]!);
  const last: number = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, seconds + length);
  return Math.max(Math.abs(first), Math.abs(control), Math.abs(last));
}
