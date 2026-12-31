import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { refuseWay } from "../path-laying/refuseWay";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { pinSurface } from "../surface-touch/pinSurface";
import { standTouch } from "../surface-touch/standTouch";
import type { IRoundDrift } from "./IRoundDrift";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { driftBalls } from "./driftBalls";
import { driftOnPlane } from "./driftOnPlane";
import { driftRound } from "./driftRound";
import { levelSpeed } from "./levelSpeed";
import { materialSpeed } from "./materialSpeed";
import { placeCarried } from "./placeCarried";
import { sweptLink } from "./sweptLink";

type Vector = IAutoMovieVector3;
type Touching = AutoMovieKinematicsSurfaceRolling.ITouching;
type Props = AutoMovieKinematicsSurfaceRolling.ITouch;

const { add, length, subtract } = AutoMovieGeometryVector3;

/**
 * Prepare to read how two sides that touch pass each other at any second of a played motion.
 *
 * Which surface bears the other one is found once.
 *
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): rigid-body contact-point velocity `v + ω × r` and tangent-plane contact migration classifying hold, roll, and slide.
 */
export function prepareTouching({
  bodies,
  a: left,
  b: right,
  still,
}: Props): (
  sample: IAutoMovieStagedSample,
) => IAutoMovieStagingResult<Touching, null> {
  const a = pinSurface({ bodies }, left);
  const b = pinSurface({ bodies }, right);
  const read: Reader =
    a.type === "loose"
      ? b.type === "loose"
        ? () => "Both sides are loose, and their points tell no place of touch."
        : overLoose(bodies, a, b, true)
      : b.type === "loose"
        ? overLoose(bodies, b, a, false)
        : overLinks(bodies, a, b, still);
  return (sample) => tellTouching(read(sample), still);
}

function tellTouching(
  seen: ISeen | string,
  still: number,
): IAutoMovieStagingResult<Touching, null> {
  if (typeof seen === "string")
    return refuseWay(
      "AutoMovieKinematicsSurfaceRolling.prepareTouch",
      {
        kind: "missing",
        value: null,
        expected: "Two sides that exist, with their speeds",
        reason: seen,
        fix: "Read the sample with rates, at a second at which both bodies exist, and relate sites on links or on a loose part.",
      },
      [],
    );
  const { point, slip } = seen;
  // The slip tells a slide by itself, whatever the place of touch does.
  if (slip > still)
    return {
      success: true,
      value: {
        state: "slides",
        point,
        slip,
        along: seen.along,
        error: seen.along === null ? 0 : seen.error,
      },
    };
  if (seen.along === null) return undecided(seen.reason);
  const { along, error } = seen;
  const least: number = Math.min(...along);
  if (Math.abs(least - still) <= error && error > 0)
    return undecided(
      `The place of touch travels at ${least} m/s give or take ${error} m/s, which leaves open whether it passes ${still} m/s.`,
    );
  return {
    success: true,
    value: { state: least > still ? "rolls" : "holds", point, slip, along, error },
  };
}

/** Refuse to tell a roll from a hold. */
function undecided(reason: string): IAutoMovieStagingResult<Touching, null> {
  return refuseWay(
    "AutoMovieKinematicsSurfaceRolling.prepareTouch",
    {
      kind: "undecided",
      value: null,
      expected: "One speed at which the place of touch travels over each surface, clearly above or below what counts as still",
      reason,
      fix: "Read a second at which the touch lies inside a smooth piece of both surfaces, or give a movement that keeps the shared length closed.",
    },
    [],
  );
}

/** A frame that a link or the world carries, with its velocity, or what is missing. */
function placeIn(
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
  { body, link, transform }: IAutoMovieResolvedFrameFixed,
): IPlaceState | string {
  const own: IPlaceState = { at: transform, velocity: REST_VELOCITY };
  if (body < 0) return own;
  const there: IAutoMovieStagedSampleBody = bodies[body]!;
  if (there.type === "absent") return "One of the bodies does not exist.";
  const { frames, velocities } = there;
  return velocities === null
    ? "The sample has no speeds."
    : placeCarried(sweptLink({ frames, velocities }, link), own);
}

function overLinks(
  bodies: Props["bodies"],
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
  still: number,
): Reader {
  const [own, other] = [anchorFrame(a), anchorFrame(b)];
  if (own === null || other === null)
    return () => "A side is computed from others, and no link carries it.";
  const pair: ReturnType<typeof pairSurfaces> = pairSurfaces(
    // Which of two round sides bears the other changes no speed.
    { bodies: bodies.map(({ rig }) => ({ rig, fixed: false })) },
    a,
    b,
  );
  return (sample) => {
    const [low, high] = [placeIn(sample, own), placeIn(sample, other)];
    if (typeof low === "string") return low;
    return typeof high === "string" ? high : passLinks(pair, low, high, still);
  };
}

/** Speeds at the place where the surfaces of two links touch. */
function passLinks(
  pair: ReturnType<typeof pairSurfaces>,
  low: IPlaceState,
  high: IPlaceState,
  still: number,
): ISeen {
  if (pair.type !== "round") {
    // What lies flat takes its place of touch along, so that travels over the first side alone.
    const slip: number = length(
      subtract(high.velocity.linear, materialSpeed(low, high.at.position)),
    );
    return { point: high.at.position, slip, along: [slip, 0], error: 0 };
  }
  const { first, over } = pair;
  const [under, round]: readonly [IPlaceState, IPlaceState] = first
    ? [high, low]
    : [low, high];
  const touch: ITouchPair | null =
    pair.touch && standTouch(pair.touch, under.at);
  const from: IPlaceState = placeSeenFrom(under, round);
  const seen: IRoundDrift = !touch
    ? driftOnPlane(over, from, still)
    : pair.underRadius !== undefined && over.points.length === 1 && !over.disc
      ? driftBalls(touch, over, from, [pair.underRadius, over.radius])
      : driftRound(touch, from, still);
  const at = {
    point: add(
      under.at.position,
      AutoMovieGeometryQuaternion.rotateVector(under.at.rotation, seen.place),
    ),
    slip: levelSpeed(seen.passes, seen.up),
  };
  if (seen.along === null)
    // What does not move leaves its place of touch where it is, whatever the surfaces are.
    return isStill(under, round, from, seen.passes)
      ? { ...at, along: [0, 0], error: 0 }
      : { ...at, along: null, reason: seen.reason };
  const [below, above] = seen.along;
  return { ...at, along: first ? [above, below] : [below, above], error: seen.error };
}

/** Whether all that is left between two movements is the rounding of both. */
function isStill(
  under: IPlaceState,
  round: IPlaceState,
  from: IPlaceState,
  passes: Vector,
): boolean {
  const turns: number = length(under.velocity.angular) + length(round.velocity.angular);
  // The speed at the touch is the difference of what both carry there.
  const speeds: number = length(under.velocity.linear) + length(round.velocity.linear) +
    AutoMovieGeometryMath.radians(turns) * length(from.at.position);
  return length(from.velocity.angular) <= BOUND_ROUNDING * turns &&
    length(passes) <= BOUND_ROUNDING * speeds;
}

/** The nearest point of a loose part under the origin of a frame on a link. */
function overLoose(
  bodies: Props["bodies"],
  { body, site }: IAutoMovieResolvedFrameLoose,
  other: IAutoMovieResolvedFrame,
  first: boolean,
): Reader {
  const frame: IAutoMovieResolvedFrameFixed | null = anchorFrame(other);
  if (frame === null)
    return () => "A side is computed from others, and no link carries it.";
  const part: number = bodies[body]!.rig.sites[site]!.loose;
  return (sample) => {
    const there: IPlaceState | string = placeIn(sample, frame);
    return typeof there === "string"
      ? there
      : passLoose(sample, body, part, there, first);
  };
}

/** Speeds at the point of a loose part that is nearest to a place. */
function passLoose(
  sample: IAutoMovieStagedSample,
  body: number,
  part: number,
  there: IPlaceState,
  first: boolean,
): ISeen | string {
  const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
  if (state.type === "absent") return "One of the bodies does not exist.";
  const [points, speeds] = [state.loose[part], state.looseSpeeds?.[part]];
  if (!points || !speeds) return "The sample has no speeds of a loose part.";
  const tx: number = there.at.position.x;
  const ty: number = there.at.position.y;
  const tz: number = there.at.position.z;
  let near: number = 0;
  let leastSq: number = Infinity;
  for (let index: number = 0, off: number = 0; off < points.length; ++index, off += 3) {
    const dx: number = points[off]! - tx;
    const dy: number = points[off + 1]! - ty;
    const dz: number = points[off + 2]! - tz;
    const distSq: number = dx * dx + dy * dy + dz * dz;
    if (distSq < leastSq) {
      near = index;
      leastSq = distSq;
    }
  }
  const nearOff: number = 3 * near;
  const point: Vector = { x: points[nearOff]!, y: points[nearOff + 1]!, z: points[nearOff + 2]! };
  const soft: Vector = { x: speeds[nearOff]!, y: speeds[nearOff + 1]!, z: speeds[nearOff + 2]! };
  const hard: Vector = materialSpeed(there, point);
  // The place of touch stays under the middle of what lies on the loose part.
  const { linear } = there.velocity;
  const [below, above]: readonly [number, number] = [
    length(subtract(linear, soft)),
    length(subtract(linear, hard)),
  ];
  return {
    point,
    slip: length(subtract(hard, soft)),
    along: first ? [below, above] : [above, below],
    error: 0,
  };
}

/** Speeds at a place of touch. */
type ISeen = Pick<Touching, "point" | "slip"> & (IRuns | IOpen);

/** The place travels at one speed over each side. */
interface IRuns {
  readonly along: readonly [a: number, b: number];

  /** Metres per second by which each may be off at most. */
  readonly error: number;
}

/** No single speed belongs to the place. */
interface IOpen {
  readonly along: null;

  /** Why. */
  readonly reason: string;
}

/** Reads the speeds from the state of all bodies, or says what is missing. */
type Reader = (sample: IAutoMovieStagedSample) => ISeen | string;
