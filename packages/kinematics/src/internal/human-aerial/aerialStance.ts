import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsApparatusOperations as Apparatus } from "@automovie/physics";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IAerialClock } from "./IAerialClock";
import type { aerialFeet } from "./aerialFeet";
import { aerialCompression } from "./aerialCompression";
import type { aerialSwing } from "./aerialSwing";

type Feet = NonNullable<ReturnType<typeof aerialFeet>["value"]>;

interface IProps {
  readonly clock: IAerialClock;
  readonly row: Reader.IAction;
  readonly part: Extract<IHumanAction.Part, { type: "flightTakeoff" | "flightLand" }>;
  readonly times: ReadonlyMap<string, number>;
  readonly start: number;
  readonly end: number;
  readonly feet: Feet;
  readonly swing?: ReturnType<typeof aerialSwing>;
  /** The body in the air as it leaves or meets the stance. */
  readonly flown: Pick<ITravelPose, "root" | "angularVelocity"> & {
    readonly velocity: Vector;
    /** The mass centre from the root, in the root's axes. */
    readonly centre: Vector;
  };
}

interface IStance extends ISupportTrack {
  readonly lowest: number;
}

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Push a body off its feet into its flight, or take it on them out of one.
 *
 * The mass centre joins the flight's own velocity, and the body its spin. It
 * winds up against the turn on the way up and lets the turn run out on the way
 * down, about its mass centre, while the feet stay.
 */
export function aerialStance({
  clock, row, part, times, start, end, feet: { feet, support }, swing, flown,
}: IProps): IAutoMovieResult<IStance, IAutoMovieCompilerFinding, null> {
  const fail = (field: string, kind: string, expected: string, reason: string) =>
    motionFailure("motion.aerial", kind, row.action, expected, reason, ["props", field]);
  const { performer, action, occurrence } = row;
  const push = part.type === "flightTakeoff" ? part.props : undefined;
  const land = part.type === "flightLand" ? part.props : undefined;
  const { give, feet: selected = "both" } = part.props;
  if (give?.type === "spring" || (push && give))
    return fail("give", "service", "a rigid support or a mat", "A sprung bed throws the body by the flightBounce operation.");
  if (typeof selected === "object" || selected === "back" || selected === "chest")
    return fail("feet", "parameter", "feet that bear", "The trunk lands on a mat out of a flight whose landing is the body.");
  const trailing: Side | undefined = selected === "leftFirst" ? "right" : selected === "rightFirst" ? "left" : undefined;
  const bears = (side: Side): boolean => trailing !== undefined || selected === "both" || side === selected;

  const base = push ? clock.entry : clock.exit;
  const spin: Vector = flown.angularVelocity;
  const arm: Vector = Q.rotateVector(flown.root.rotation, flown.centre);
  /** Where the root of the settled body stands while the mass centre is where the flight has it. */
  const met: Vector = V.subtract(V.add(flown.root.position, arm), Q.rotateVector(base.rotation, flown.centre));
  const velocity: Vector = V.add(flown.velocity, V.cross(spin, arm));

  const span: number = end - start;
  if (push?.lowest !== undefined && push.descent !== undefined)
    return fail("lowest", "timing", "one low point", "Provide either a named low point or a descent fraction.");
  const low: number | undefined = push?.lowest !== undefined ? times.get(push.lowest)
    : push?.descent === undefined ? undefined : start + span * push.descent;
  if (push?.lowest !== undefined && low === undefined)
    return fail("lowest", "reference", push.lowest, "The low point names no instant of the action.");
  if (low !== undefined && !(start < low && low < end))
    return fail("lowest", "timing", "a low point inside the push",
      `The push lasts from ${start.toFixed(3)} to ${end.toFixed(3)} s and is lowest at ${low.toFixed(3)} s.`);
  const running = !!push && "type" in push.launch && push.launch.type === "course" && push.launch.travel === "entered";
  const heading = Q.rotateVector(base.rotation, { x: 0, y: 0, z: 1 });
  const sink = give && Apparatus.prepareCushionSink(give.frequency, Math.max(0, -velocity.y), clock.gravity || Gravity.STANDARD);
  const { lowest, depth, curve, back } = aerialCompression({
    feet, start, end, forward: V.dot(velocity, heading), depth: part.props.depth, stroke: push?.stroke,
    // A mat takes the fall itself, so the knees only follow it.
    speed: push ? velocity.y : sink ? 0 : -velocity.y,
    push: push ? { low, running, extensionOnly: clock.driveSeconds !== undefined,
      vertical: clock.launch.x === 0 && clock.launch.z === 0 } : null,
  });
  const arms = swing?.prepare(start, lowest, end);

  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  for (const foot of feet) {
    if (!bears(foot.side)) continue;
    const name = `${foot.side}Foot` as const;
    const touch: number = foot.side === trailing ? lowest : start;
    const contact = { performer, action, part: name, start: touch, end, support, counterpart: null };
    contacts.push({ ...contact, kind: "plant", end: foot.heel ? lowest : end,
      socket: { type: "point", point: foot.flat.socket } });
    if (foot.heel) contacts.push({ ...contact, kind: "pivot", start: lowest,
      socket: { type: "point", point: foot.pivot.socket } });
    if (land) footfalls.push({
      id: [performer, action, ...occurrence.path, ...occurrence.iterations, "landing", name, touch].join("/"),
      performer, foot: name, filmSecond: touch, point: foot.flat.site, velocity: foot.side === trailing ? ZERO : velocity,
    });
  }

  function level(axis: "x" | "z") {
    const from: number = push ? base.position[axis] : met[axis];
    return poseCurve([
      { second: start, value: from, velocity: push && !running ? 0 : velocity[axis] },
      ...(back || (push && clock.driveSeconds !== undefined)
        ? [{ second: lowest, value: from - heading[axis] * back, velocity: 0 }] : []),
      { second: end, value: push ? met[axis] : base.position[axis], velocity: push ? velocity[axis] : 0 },
    ]);
  }
  const x = level("x"), z = level("z");
  // What the stance and the flight differ by in height closes over the whole stance.
  const from: number = push ? base.position.y : met.y;
  const rise: number = (push ? met.y : base.position.y) - from;

  // The spin of the flight begins or ends within the leg's own stroke.
  const reach: number = push ? end - lowest : lowest - start;
  const tilt: Vector = Rotations.rotationVectorLog(Q.multiply(base.rotation, Q.inverse(flown.root.rotation)));
  const spins: boolean = V.length(spin) > 0, tilts: boolean = !push && V.length(tilt) > 0;
  function lean(second: number): { rotation: Rotation; rate: Vector } {
    let { rotation } = push ? base : flown.root;
    let rate: Vector = ZERO;
    if (tilts) {
      const u: number = (second - start) / span;
      rotation = Q.multiply(Q.fromAxisAngleVector(V.scale(tilt, Unit.smoothstep(u))), rotation);
      rate = V.scale(tilt, Unit.smoothstepRate(u) / span);
    }
    const u: number = push ? (second - lowest) / reach : (second - start) / reach;
    if (!spins || !(u >= 0 && u <= 1)) return { rotation, rate };
    const share: number = (push ? u * u * (u - 1) : u * (1 - u) ** 2) * reach;
    const speed: number = push ? u * (3 * u - 2) : (1 - u) * (1 - 3 * u);
    const turn: Rotation = Q.fromAxisAngleVector(V.scale(spin, share));
    return { rotation: Q.multiply(turn, rotation), rate: V.add(V.scale(spin, speed), Q.rotateVector(turn, rate)) };
  }

  function at(second: number, left: boolean): ITravelPose {
    const a = x.at(second, left), b = curve.at(second, left), c = z.at(second, left);
    const u: number = (second - start) / span;
    const mat = sink?.at(second - start);
    const { rotation, rate } = lean(second);
    const hung: Vector = Q.rotateVector(rotation, flown.centre);
    const bearing: Vector = { x: a.value, z: c.value,
      y: mat ? met.y - mat.depth : from + rise * Unit.smoothstep(u) + b.value };
    const position: Vector = V.add(bearing, V.subtract(Q.rotateVector(base.rotation, flown.centre), hung));
    const limbs: ITravelPose["limbs"] = {};
    for (const foot of feet) {
      const pivot: boolean = !!foot.heel && (second > lowest || (second === lowest && !left));
      const held = pivot ? foot.at(Unit.smoothstep((second - lowest) / (end - lowest))) : foot.flat.frame;
      const planted: boolean = bears(foot.side) &&
        (foot.side !== trailing || second > lowest || (second === lowest && !left));
      // The trailing foot keeps its place under the hips until they are lowest.
      const above: number = (foot.side === trailing && !planted ? b.value + depth : 0) - (mat?.depth ?? 0);
      limbs[`${foot.side}Leg`] = {
        point: { ...held.position, y: held.position.y + above }, rotation: held.rotation, bend: V.add(position, foot.pole),
        planted, reach: planted ? "exact" : "along", contact: planted ? (pivot ? foot.pivot : foot.flat).socket : undefined,
      };
    }
    return {
      root: { position, rotation }, angularVelocity: rate,
      velocity: V.subtract({ x: a.rate, z: c.rate, y: mat ? -mat.speed : b.rate + (rise * Unit.smoothstepRate(u)) / span },
        V.cross(rate, hung)),
      joints: arms?.(second, left) ?? [], limbs,
    };
  }
  return { success: true, value: { contacts, footfalls, knots: [start, lowest, end], at, lowest } };
}
