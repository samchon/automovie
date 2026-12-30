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
import { pinSurface } from "../surface-touch/pinSurface";
import { standTouch } from "../surface-touch/standTouch";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { placeCarried } from "./placeCarried";
import { sweptLink } from "./sweptLink";

type Vector = IAutoMovieVector3;
type Touching = AutoMovieKinematicsSurfaceRolling.ITouching;
type Props = AutoMovieKinematicsSurfaceRolling.ITouch;

const { add, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;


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
  seen: ISeen | IUndecided | string,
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
  if ("undecided" in seen)
    return refuseWay(
      "AutoMovieKinematicsSurfaceRolling.prepareTouch",
      {
        kind: "undecided",
        value: null,
        expected: "A converged contact-point migration rate on both curved surfaces",
        reason: seen.undecided,
        fix: "Use smooth analytic contact surfaces or avoid discontinuous contact ridges at the sampled state.",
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
): ISeen | IUndecided {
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
  const { arm, up, distance }: IRoundTouch = meetRound(touch, over, from.at);
  const place: Vector = add(from.at.position, arm);
  const omega = scale(from.velocity.angular, AutoMovieGeometryMath.radians(1));
  const centre = add(arm, scale(up, over.radius));
  let runs: Vector | null = null;
  if (!touch) {
    // The lowest vertices (or their mean at a tie) turn with the body.
    // The radius below them stays along the plane normal.
    runs = add(from.velocity.linear, cross(omega, centre));
    if (over.disc) {
      const axis = AutoMovieGeometryQuaternion.rotateVector(from.at.rotation, over.disc.axis);
      const across = subtract(up, scale(axis, axis.y));
      const lean = length(across);
      // touchSurface uses the middle when the whole disc is level.
      if (lean > 1e-12) {
        const unit = scale(across, 1 / lean);
        const dAxis = cross(omega, axis);
        const dAcross = scale(add(scale(axis, dAxis.y), scale(dAxis, axis.y)), -1);
        const rim = scale(unit, -over.disc.radius);
        const dRim = scale(subtract(dAcross, scale(unit, dot(unit, dAcross))), -over.disc.radius / lean);
        runs = add(subtract(runs, cross(omega, rim)), dRim);
      }
    }
  } else if (pair.underRadius !== undefined && over.points.length === 1 && !over.disc) {
    // The normal joins the centres. Its derivative is the tangent part
    // of their relative velocity divided by their separation.
    const span = distance + over.radius + pair.underRadius;
    if (span > 0) {
      const velocity = add(from.velocity.linear, cross(omega, centre));
      const tangent = subtract(velocity, scale(up, dot(velocity, up)));
      runs = subtract(velocity, scale(tangent, over.radius / span));
    }
  }
  if (!runs) {
    // Non-sphere curved-on-curved fallback: adaptively halve a scale-relative
    // centred difference with Richardson error certification, failing closed as
    // `undecided` if curvature/ridge discontinuities prevent convergence.
    const reach = Math.max(length(arm), length(place), over.radius, over.disc?.radius ?? 0);
    const speed = length(from.velocity.linear);
    const frequency = Math.max(length(omega), reach > 0 ? speed / reach : 0);
    if (frequency === 0) {
      runs = from.velocity.linear;
    } else {
      let dt = (1 / 131072) / frequency;
      if (!(dt > 0 && dt < Infinity))
        return { undecided: "Curved contact migration step exceeded finite floating-point scaling." };
      const armAt = (t: number): Vector => {
        const at: IAutoMovieRigidTransform = {
          position: add(from.at.position, scale(from.velocity.linear, t)),
          rotation: AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.fromAxisAngleVector(scale(omega, t)), from.at.rotation,
          )),
        };
        return meetRound(touch, over, at).arm;
      };
      const diff = (h: number): Vector => scale(subtract(armAt(h), armAt(-h)), 0.5 / h);
      let d1 = diff(dt);
      let d2 = diff(dt * 0.5);
      let bestErr = length(subtract(d2, d1)) / 3;
      let best = scale(subtract(scale(d2, 4), d1), 1 / 3);
      const tol = Math.max(still * 1e-3, 1e-6 * Math.max(length(d2), speed));
      const minDt = (16 * Number.EPSILON) / frequency;
      while (bestErr > tol && dt * 0.5 > minDt) {
        dt *= 0.5;
        d1 = d2;
        d2 = diff(dt * 0.5);
        const nextErr = length(subtract(d2, d1)) / 3;
        if (!(nextErr <= bestErr)) break;
        bestErr = nextErr;
        best = scale(subtract(scale(d2, 4), d1), 1 / 3);
      }
      const maxAccepted = Math.max(still * 0.25, 1e-4 * Math.max(length(best), speed));
      if (!(Number.isFinite(bestErr) && bestErr <= maxAccepted))
        return {
          undecided: `Curved contact migration did not converge within residual bound (${bestErr} > ${maxAccepted} m/s).`,
        };
      runs = add(from.velocity.linear, best);
    }
  }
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

/** Uncertified contact-point migration residual. */
interface IUndecided {
  readonly undecided: string;
}

/** Reads the speeds from the state of all bodies, or says what is missing or undecided. */
type Reader = (sample: IAutoMovieStagedSample) => ISeen | IUndecided | string;
