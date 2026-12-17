import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { AutoMovieCorePhysicalProjectile } from "../../physics/dynamics/AutoMovieCorePhysicalProjectile";
import { ballisticMagnusFactor } from "../airborne-motion/ballistic-spin/ballisticMagnusFactor";
import { prepareBallisticSpin } from "../airborne-motion/ballistic-spin/prepareBallisticSpin";
import { prepareMagnusLeg } from "../airborne-motion/ballistic-spin/prepareMagnusLeg";
import { resolveProjectileTangent } from "../projectile-flight/resolveProjectileTangent";
import type { ISegment } from "./ISegment";
import type { IUnitPlane } from "./IUnitPlane";
import { firstApproach } from "./firstApproach";
import { prepareFree } from "./prepareFree";
import { prepareResting } from "./prepareResting";
import { withSpin } from "./withSpin";

/**
 * Prepare a ball flight and its plane rebounds.
 */
export function ballisticPrepare(
  flight: AutoMovieCoreMotionBallistic.IFlight,
): AutoMovieCoreMotionBallistic.IPrepared {
  const { attitude, drag, end, spin, radius }: AutoMovieCoreMotionBallistic.IFlight = flight;
  const activeDrag: IAutoMovieProjectile.IDrag | undefined =
    drag !== undefined &&
    drag.coefficient !== 0 &&
    drag.area !== 0 &&
    drag.density !== 0
      ? drag
      : undefined;
  if (attitude !== undefined && attitude.kind !== "fixed")
    throw new RangeError("Ball flight requires fixed visual attitude.");
  const rotation: IAutoMovieQuaternion | undefined =
    attitude === undefined
      ? undefined
      : AutoMovieCoreQuaternion.copy(
          attitude.rotation ?? AutoMovieCoreQuaternion.identity(),
        );
  const start: number = flight.start ?? 0;
  const gravity: IAutoMovieVector3 = { ...flight.gravity };
  if (
    spin !== undefined &&
    (radius < 0 ||
      spin.mass <= 0 ||
      spin.gyration <= 0 ||
      (spin.magnus ?? 1) < 0 ||
      (spin.density ?? 0) < 0 ||
      (spin.halflife ?? Infinity) <= 0 ||
      flight.impacts?.some(
        (plane: AutoMovieCoreMotionBallistic.IImpactPlane): boolean => (plane.friction ?? 0) < 0,
      ))
  )
    throw new RangeError(
      "Supply a nonnegative ball radius, Magnus multiplier, density and friction, and positive mass, gyration and spin half-life.",
    );
  const factor: number =
    spin === undefined ? 0 : ballisticMagnusFactor(spin, radius);
  const halflife: number = spin?.halflife ?? Infinity;
  if (activeDrag !== undefined) {
    if (radius <= 0)
      throw new RangeError(
        "Ball flight with drag requires a positive radius.",
      );
    if (activeDrag.wind !== undefined)
      throw new RangeError("Ball flight with drag requires still air.");
    if ((flight.impacts?.length ?? 0) !== 0)
      throw new RangeError(
        "Ball flight with drag does not have prepared plane impacts.",
      );
    if (factor !== 0)
      throw new RangeError(
        "Ball flight with drag requires Magnus lift disabled.",
      );
  }
  const planes: IUnitPlane[] = (flight.impacts ?? []).map(
    (p: AutoMovieCoreMotionBallistic.IImpactPlane): IUnitPlane => {
      const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        p.normal,
      );
      return {
        point: p.point,
        normal,
        fall: 0.5 * AutoMovieCoreVector3.dot(gravity, normal),
        restitution: p.restitution,
        friction: p.friction ?? 0,
      };
    },
  );
  const segments: ISegment[] = [];
  const impacts: AutoMovieCoreMotionBallistic.IImpact[] = [];
  let t0: number = start;
  let p0: IAutoMovieVector3 = { ...flight.origin };
  let v0: IAutoMovieVector3 = { ...flight.velocity };
  let angular: IAutoMovieVector3 | undefined =
    spin === undefined ? undefined : { ...spin.angular };
  for (let k: number = 0;; ++k) {
    const remaining: number = end - t0;
    const span: number = Math.max(0, remaining);
    const candidates: readonly IUnitPlane[] = k < 256 ? planes : [];
    const spinAt: ((t: number) => IAutoMovieVector3) | undefined =
      angular === undefined
        ? undefined
        : prepareBallisticSpin(angular, halflife);
    const liftRate: IAutoMovieVector3 | undefined =
      factor === 0 || angular === undefined
        ? undefined
        : AutoMovieCoreVector3.scale(angular, factor);
    const turnRate: number =
      liftRate === undefined ? 0 : AutoMovieCoreVector3.length(liftRate);
    let hit: number = Infinity;
    let which: number = -1;
    let free: (t: number) => AutoMovieCoreMotionBallistic.IState;
    if (activeDrag !== undefined) {
      // The drag integration needs an ordered, bounded span.
      if (remaining < 0 || remaining === Infinity)
        throw new RangeError(
          "Ball flight with drag requires a finite, ordered elapsed span.",
        );
      const dragged: IAutoMovieProjectileFlight =
        AutoMovieCorePhysicalProjectile.dragFlight({
          origin: p0,
          velocity: v0,
          gravity,
          drag: activeDrag,
        });
      // Crossing this boundary would make the live reader integrate again.
      const preparedEnd: number =
        dragged.step * AutoMovieCorePhysicalProjectile.DRAG_CHUNK;
      if (span >= preparedEnd)
        throw new RangeError(
          `Ball flight with drag spans ${span} s and requires less than ${preparedEnd} s to stay in the prepared interval.`,
        );
      free = withSpin(dragged.at, spinAt);
    } else if (
      span > 0 &&
      liftRate !== undefined &&
      turnRate !== 0 &&
      (AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.cross(liftRate, v0),
      ) !== 0 ||
        AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.cross(liftRate, gravity),
        ) !== 0)
    ) {
      const curved: ReturnType<typeof prepareMagnusLeg> = prepareMagnusLeg({
        origin: p0,
        velocity: v0,
        gravity,
        liftRate,
        turnRate,
        spinAt: spinAt!,
        halflife,
        radius,
        span,
        planes: candidates,
      });
      free = curved.state;
      hit = curved.hit;
      which = curved.plane;
    } else {
      free = withSpin(prepareFree(p0, v0, gravity), spinAt);
      for (const [i, plane] of candidates.entries()) {
        const approach: number = firstApproach(
          plane.fall,
          AutoMovieCoreVector3.dot(v0, plane.normal),
          AutoMovieCoreVector3.dot(
            AutoMovieCoreVector3.subtract(p0, plane.point),
            plane.normal,
          ) - radius,
          span,
        );
        if (approach < hit) {
          hit = approach;
          which = i;
        }
      }
    }
    segments.push({ start: t0, state: free });
    if (which < 0) break;
    const time: number = t0 + hit;
    const { position: p, velocity: v, angular: arriving }: AutoMovieCoreMotionBallistic.IState = free(
      hit,
    );
    const plane: IUnitPlane = planes[which]!;
    const along: number = AutoMovieCoreVector3.dot(v, plane.normal);
    const rebound: number = -along * plane.restitution;
    impacts.push({ time, plane: which });
    const bounced: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      v,
      plane.normal,
      rebound - along,
    );
    if (arriving === undefined || plane.friction === 0 || radius === 0) {
      v0 = bounced;
      angular = arriving;
    } else {
      const tangent: ReturnType<typeof resolveProjectileTangent> =
        resolveProjectileTangent(
          AutoMovieCoreVector3.addScaled(v, plane.normal, -along),
          plane.normal,
          plane.friction * (rebound - along),
          { radius, gyration: spin!.gyration, spin: arriving },
        );
      v0 = AutoMovieCoreVector3.subtract(bounced, tangent.loss);
      angular = tangent.spin;
    }
    p0 = p;
    t0 = time;
    if (rebound < 1e-3) {
      const tangent: IAutoMovieVector3 =
        angular === undefined || plane.friction === 0 || radius === 0
          ? AutoMovieCoreVector3.addScaled(v, plane.normal, -along)
          : AutoMovieCoreVector3.addScaled(v0, plane.normal, -rebound);
      segments.push({
        start: time,
        state: withSpin(
          prepareResting(p, tangent),
          angular === undefined
            ? undefined
            : prepareBallisticSpin(angular, Infinity),
        ),
      });
      break;
    }
  }
  const firstAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      segments.length,
      (index: number): number => segments[index]!.start,
    );
  return {
    impacts,
    at: (t: number): AutoMovieCoreMotionBallistic.IState => {
      const held: number = Math.min(Math.max(t, start), end);
      const segment: ISegment =
        segments[Math.max(0, firstAfter(held) - 1)]!;
      const state: AutoMovieCoreMotionBallistic.IState = segment.state(held - segment.start);
      return rotation === undefined
        ? state
        : { ...state, rotation: { ...rotation } };
    },
  };
}
