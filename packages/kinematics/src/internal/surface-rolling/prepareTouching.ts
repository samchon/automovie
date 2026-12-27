import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieRigidTransform,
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
import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import { meetRound } from "../surface-touch/meetRound";
import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { standTouch } from "../surface-touch/standTouch";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { placeCarried } from "./placeCarried";
import { sweptLink } from "./sweptLink";

type Vector = IAutoMovieVector3;
type Touching = AutoMovieKinematicsSurfaceRolling.ITouching;
type Props = AutoMovieKinematicsSurfaceRolling.ITouch;

const { add, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;

/** Seconds over which the place of touch is followed to read its speed. */
const MOMENT: number = 1 / 1000;

/**
 * Prepare to read how two sides that touch pass each other at any second of a played motion.
 *
 * Which surface bears the other one is found once.
 *
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): rigid-body contact-point velocity `v + ω × r` and tangent-plane contact migration classifying hold, roll, and slide.
 */
export function prepareTouching({
  bodies,
  a,
  b,
  still,
}: Props): (
  sample: IAutoMovieStagedSample,
) => IAutoMovieStagingResult<Touching, null> {
  const read: Reader =
    a.type === "loose"
      ? b.type === "loose"
        ? () => "Both sides are loose, and their points tell no place of touch."
        : overLoose(bodies, a, b, true)
      : b.type === "loose"
        ? overLoose(bodies, b, a, false)
        : overLinks(bodies, a, b);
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
  const { point, slip, along } = seen;
  return {
    success: true,
    value: {
      state:
        slip > still
          ? "slides"
          : Math.min(...along) > still
            ? "rolls"
            : "holds",
      point,
      slip,
      along,
    },
  };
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

/** Velocity of the point of a moving frame that lies somewhere. */
function speedAt({ at, velocity }: IPlaceState, point: Vector): Vector {
  return add(
    velocity.linear,
    cross(
      scale(velocity.angular, AutoMovieGeometryMath.radians(1)),
      subtract(point, at.position),
    ),
  );
}

function overLinks(
  bodies: Props["bodies"],
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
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
    return typeof high === "string" ? high : passLinks(pair, low, high);
  };
}

/** Speeds at the place where the surfaces of two links touch. */
function passLinks(
  pair: ReturnType<typeof pairSurfaces>,
  low: IPlaceState,
  high: IPlaceState,
): ISeen {
  if (pair.type !== "round") {
    // What lies flat takes its place of touch along, so that travels over the first side alone.
    const slip: number = length(
      subtract(high.velocity.linear, speedAt(low, high.at.position)),
    );
    return { point: high.at.position, slip, along: [slip, 0] };
  }
  const { first, over } = pair;
  const [under, round]: readonly [IPlaceState, IPlaceState] = first
    ? [high, low]
    : [low, high];
  const touch: Parameters<typeof meetRound>[0] =
    pair.touch && standTouch(pair.touch, under.at);
  const from: IPlaceState = placeSeenFrom(under, round);
  const { arm, up }: IRoundTouch = meetRound(touch, over, from.at);
  const place: Vector = add(from.at.position, arm);
  // The place itself runs on while the round side moves for a moment as it does now.
  const later: IAutoMovieRigidTransform = {
    position: add(from.at.position, scale(from.velocity.linear, MOMENT)),
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.fromAxisAngleVector(
          scale(
            from.velocity.angular,
            AutoMovieGeometryMath.radians(1) * MOMENT,
          ),
        ),
        from.at.rotation,
      ),
    ),
  };
  const runs: Vector = scale(
    subtract(add(later.position, meetRound(touch, over, later).arm), place),
    1 / MOMENT,
  );
  const level = (speed: Vector): number =>
    length(subtract(speed, scale(up, dot(speed, up))));
  const passes: Vector = speedAt(from, place);
  const [below, above]: readonly [number, number] = [
    level(runs),
    level(subtract(runs, passes)),
  ];
  return {
    point: add(
      under.at.position,
      AutoMovieGeometryQuaternion.rotateVector(under.at.rotation, place),
    ),
    slip: level(passes),
    along: first ? [above, below] : [below, above],
  };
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
  const read = (from: Float32Array, index: number): Vector => ({
    x: from[3 * index]!,
    y: from[3 * index + 1]!,
    z: from[3 * index + 2]!,
  });
  let [near, least]: [number, number] = [0, Infinity];
  for (let index: number = 0; 3 * index < points.length; ++index) {
    const away: number = AutoMovieGeometryVector3.distance(
      read(points, index),
      there.at.position,
    );
    if (away < least) [near, least] = [index, away];
  }
  const point: Vector = read(points, near);
  const soft: Vector = read(speeds, near);
  const hard: Vector = speedAt(there, point);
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
  };
}

/** Speeds at a place of touch. */
type ISeen = Omit<Touching, "state">;

/** Reads the speeds from the state of all bodies, or says what is missing. */
type Reader = (sample: IAutoMovieStagedSample) => ISeen | string;
