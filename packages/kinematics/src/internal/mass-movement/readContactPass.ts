import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigFreedom,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlaceState } from "../least-work/IPlaceState";
import { poseBody } from "../least-work/poseBody";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IRoller } from "../surface-rolling/IRoller";
import { placeFixed } from "../surface-rolling/placeFixed";
import { readRoller } from "../surface-rolling/readRoller";
import { weighFilled } from "../tree-sweep/weighFilled";
import type { IMovementSource } from "./IMovementSource";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { drawStraight } from "./drawStraight";
import { measureSpinInertia } from "./measureSpinInertia";
import { readPolynomial } from "./readPolynomial";
import { seeRolling } from "./seeRolling";
import { statesCoordinate } from "./statesCoordinate";

/**
 * Tell what the axle of a round side can pass on along the plane that it rolls on.
 *
 * A force at the touch turns the round side about its axle, so without a moment there it only
 * speeds up the turn. With the moment `M` of the axle, the inertia `I` about it and the turn
 * `w`, the force is `(M - I w') / r`. `M` lies within the strength of the coordinate, widened by
 * the friction of its bearing.
 *
 * A turn that the author gives is given by whatever it takes, so where nothing states its strength
 * nothing bounds it. A turn that nobody gives and whose strength nobody states is told without
 * bounds, so that whoever knows the forces can name what the axle was taken to pass on.
 *
 * @param roundBorne Whether the round side is the one that is borne.
 * @param knots Seconds at which the movement of a side begins a new piece, with both ends, rising.
 * @returns Nothing where no axle bounds the force, or where the movement of the round side is not
 *   known yet.
 */
export function readContactPass(
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  relation: number,
  roundBorne: boolean,
  knots: readonly number[],
  undecided?: () => void,
): AutoMovieKinematicsMassMovement.IPass | undefined {
  const { staging, pieces } = source;
  const roller: IRoller | string | null = readRoller(staging, relation);
  if (roller === null || typeof roller === "string" || roller.spin < 0)
    return undefined;
  const { pair, spin } = roller;
  const { body, link } = pair.round;
  const placements: readonly IAutoMovieResolvedPieces[] = pieces.filter((one) =>
    one.body === body && one.interval.start < interval.end && one.interval.end > interval.start,
  );
  const { rig } = staging.bodies[body]!;
  const freedom: IAutoMovieRigFreedom | null = coordinateFreedomOf(rig, spin);
  const motion = rig.rig.joints![rig.links[link]!.joint]!.motion;
  if (
    !placements.length ||
    !freedom ||
    motion.type !== "axes" ||
    (freedom.range &&
    freedom.range.least === freedom.range.most)
  )
    return undefined;
  const { strength, friction = 0 }: IAutoMovieRigFreedom = freedom;
  if (!strength && statesCoordinate(source, body, spin, interval))
    return undefined;

  const { direction }: { readonly direction: IAutoMovieVector3 } = motion.axes.at(-1)!;
  const spinAt = (
    stretch: IAutoMovieMotionInterval,
    second: number,
  ): IAutoMovieVector3 | null => {
    const placed: IPlaceState | string = placeFixed(
      staging,
      pieces,
      {
        body,
        link,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      },
      second,
      second < stretch.end ? "right" : "left",
    );
    return typeof placed === "string"
      ? null
      : AutoMovieGeometryQuaternion.rotateVector(placed.at.rotation, direction);
  };
  /** The direction and both forces are drawn over the same seconds, so each lever is placed once. */
  const levers: Map<string, ILever | null> = new Map();
  const seeLever = (
    stretch: IAutoMovieMotionInterval,
    second: number,
  ): ILever | null => {
    const key: string = `${stretch.start}/${stretch.end}/${second}`;
    const before: ILever | null | undefined = levers.get(key);
    if (before !== undefined) return before;
    const lever: ILever | null = placeLever(stretch, second);
    levers.set(key, lever);
    return lever;
  };
  const placeLever = (
    stretch: IAutoMovieMotionInterval,
    second: number,
  ): ILever | null => {
    const seen = seeRolling(source, pair, stretch, second);
    const axis: IAutoMovieVector3 | null = spinAt(stretch, second);
    if (!seen || !axis) return null;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryVector3.scale(seen.up, roundBorne ? 1 : -1));
    const part: number = AutoMovieGeometryVector3.length(way);
    return part > FLAT
      ? { along: AutoMovieGeometryVector3.scale(way, 1 / part), arm: seen.radius * part }
      : null;
  };
  const { angle, time } = source.tolerance ?? staging.staging.tolerance;
  const along: IAutoMovieStagedCurve | null = drawStraight(
    (stretch, second) => {
      const lever: ILever | null = seeLever(stretch, second);
      return lever && [lever.along.x, lever.along.y, lever.along.z];
    },
    knots,
    "place",
    AutoMovieGeometryMath.radians(angle),
    time,
  );
  if (!along) {
    undecided?.();
    return undefined;
  }
  if (!strength) return { along, least: null, most: null };

  const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
    staging,
    pieces,
    body,
    interval.start,
    "right",
    new Map(),
  );
  const axis: IAutoMovieVector3 | null = spinAt(interval, interval.start);
  if (typeof pose === "string" || !axis) {
    undecided?.();
    return undefined;
  }
  const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, pose, want: {} });
  if (!swept.success) {
    undecided?.();
    return undefined;
  }
  const { frames } = swept.value;
  const origin: IAutoMovieVector3 = {
    x: frames[7 * link]!,
    y: frames[7 * link + 1]!,
    z: frames[7 * link + 2]!,
  };
  const masses = weighFilled(rig, pose.values, source.weigh?.(rig).masses);
  const inertia: number = measureSpinInertia(
    rig,
    masses,
    frames,
    link,
    axis,
    origin,
  );
  // Every cut of the wheel's placement belongs to the knot grid. The
  // outgoing piece gives both limits of this stretch, even on a jump.
  const spins = new Map<number, readonly number[]>();
  const coefficients = (stretch: IAutoMovieMotionInterval): readonly number[] | null => {
    const known = spins.get(stretch.start);
    if (known) return known;
    const own = placements.find((one) => holdsAt(one.interval, stretch.start, "right"));
    if (!own) return null;
    const curve = own.coordinates[spin];
    const values = curve
      ? cutCurveNumbers(curve, { begin: stretch.start, end: stretch.end })[0]!
      : [own.still[spin]!, 0, 0, 0];
    spins.set(stretch.start, values);
    return values;
  };
  const allowed: number = DRAWN * masses.reduce((
    sum,
    { mass },
  ) => sum + mass, 0) * AutoMovieGeometryVector3.length(staging.staging.gravity) ||
    DRAWN;
  const draw = (raises: boolean): IAutoMovieStagedCurve | null => drawStraight(
    (stretch, second) => {
      const lever: ILever | null = seeLever(stretch, second);
      if (!lever) return null;
      const values = coefficients(stretch);
      if (!values) return null;
      const [a, b, c, d] = values;
      const at: number = second - stretch.start;
      const given: number = AutoMovieGeometryRigRoomOperations.strengthOf(strength, readPolynomial([a!, b!, c!, d!], at), readPolynomial([b!, 2 * c!, 3 * d!], at), raises) + friction;
      const taken: number = inertia * AutoMovieGeometryMath.radians(readPolynomial([2 * c!, 6 * d!], at));
      return [((raises ? given : -given) - taken) / lever.arm];
    },
    knots,
    "scalar",
    allowed,
    time,
  );
  const [least, most]: readonly (IAutoMovieStagedCurve | null)[] = [
    draw(false),
    draw(true),
  ];
  if (least && most) return { along, least, most };
  undecided?.();
  return undefined;
}

/**
 * Share of the weight of the round body by which a written bound may miss the true one. The
 * bound is compared with loads of the size of that weight. Without weight it is in newtons.
 */
const DRAWN: number = 1e-3;

/** Part of its radius below which a round side has no lever about its axis. */
const FLAT: number = 1e-6;

/** A lever of a round side at one second. */
interface ILever {
  /** Unit direction along the plane in which a force on the borne side takes from the turn. */
  readonly along: IAutoMovieVector3;

  /** Metres from the axis to the line of that force. */
  readonly arm: number;
}
