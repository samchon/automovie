import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistanceToSegment } from "../../collider-distance/prepareHumanCollidersDistanceToSegment";
import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { ISurface as IHumanPropSweepCollidersSurface } from "../../prop-contact/human-prop-sweep-colliders/ISurface";
import type { Surface as HumanPropSweepCollidersSurface } from "../../prop-contact/human-prop-sweep-colliders/Surface";
import { preparePointVelocity } from "../../prop-contact/human-prop-sweep-colliders/preparePointVelocity";
import { prepareSeparating } from "../../prop-contact/human-prop-sweep-colliders/prepareSeparating";
import type { IApproach as IHumanPropCatchHandsApproach } from "../../prop-interception/human-prop-catch-hands/IApproach";
import { prepareOmit as humanPropCatchHandsPrepareOmit } from "../../prop-interception/human-prop-catch-hands/prepareOmit";
import { prepareHumanPerformanceBones } from "../prepareHumanPerformanceBones";
import { prepareHumanPerformanceProjectileRoot } from "../prepareHumanPerformanceProjectileRoot";
import type { Collide as HumanPropSweepCollide } from "./Collide";
import type { IMet as IHumanPropSweepMet } from "./IMet";
import type { ISpan as IHumanPropSweepSpan } from "./ISpan";
import { distanceFromRoot } from "./distanceFromRoot";
import { prepareStillSweepRoot } from "./prepareStillSweepRoot";

/**
 * A person's collider, read on their displayed bones without the hands that
 * approach the prop, and passed over while a bound around their root shows
 * them out of reach.
 */
export function preparePerson(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  approaches: readonly IHumanPropCatchHandsApproach[],
  radius: number | undefined,
): HumanPropSweepCollide {
  const { subject, body } = person.performer;
  const id: string = `person:${subject}`;
  const reach: number = body.measure.stature;
  const reserved: readonly IHumanPropCatchHandsApproach[] =
    approaches.filter(
      (grip: IHumanPropCatchHandsApproach): boolean =>
        grip.subject === subject,
    );
  const omit: ReturnType<typeof humanPropCatchHandsPrepareOmit> =
    humanPropCatchHandsPrepareOmit(reserved);
  const shown: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, subject);
  const rooted: ReturnType<typeof prepareHumanPerformanceProjectileRoot> =
    prepareHumanPerformanceProjectileRoot(self, subject);
  const nearestOf: ReturnType<typeof prepareHumanCollidersNearest> =
    prepareHumanCollidersNearest(body);
  const segmentOf: ReturnType<typeof prepareHumanCollidersDistanceToSegment> =
    prepareHumanCollidersDistanceToSegment(body);
  function bones(t: number): IAutoMovieResolvedBones {
    const read: IAutoMovieResolvedBones = shown(t);
    return reserved.length === 0 ? read : omit(t, read);
  }
  // The struck bone's motion carries the surface point, read on the displayed
  // pose the sweep reads.
  function prepareCarried(
    bone: AutoMovieHumanoidBone,
  ): (t: number) => IAutoMovieRigidTransform {
    const only: readonly AutoMovieHumanoidBone[] = [bone];
    const index: number = AutoMovieEngineBoneIndex[bone];
    const read: ReturnType<typeof prepareHumanPerformanceBones> =
      prepareHumanPerformanceBones(self, subject, only);
    return (t: number): IAutoMovieRigidTransform =>
      AutoMovieEngineRigidTransform.bone(read(t)[index]!);
  }
  return ({ zero, horizon, clear }: IHumanPropSweepSpan): readonly IHumanPropSweepMet[] => {
    const fixed: IAutoMovieVector3 | undefined =
      clear === undefined
        ? undefined
        : prepareStillSweepRoot(person, zero, zero + horizon, rooted);
    // Keep the same scalar distance in the ordered scan. Removing an opaque
    // row can change the chosen scan, and even its positive gap can enter
    // the contact bracket. A clear window only removes the displayed reads.
    const outside: IAutoMovieVector3 | undefined =
      fixed !== undefined && clear?.(fixed, reach) === true ? fixed : undefined;
    function root(t: number): IAutoMovieVector3 {
      return outside ?? rooted(zero + t);
    }
    function gap(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      centre: IAutoMovieVector3,
    ): number {
      // The admitted finite sphere has no segment to project onto. This
      // is the same scaled norm the point-segment kernel uses at zero span.
      return outside !== undefined && a === b
        ? Math.hypot(a.x - centre.x, a.y - centre.y, a.z - centre.z) - reach
        : distanceFromRoot(a, b, centre, reach);
    }
    const surface: HumanPropSweepCollidersSurface = (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): IHumanPropSweepCollidersSurface => {
      const near: ReturnType<ReturnType<typeof nearestOf>> = nearestOf(
        bones(zero + t),
      )(a, b);
      return {
        normal: near.normal,
        velocity: preparePointVelocity(
          prepareCarried(near.bone),
        )(near.point, zero + t),
      };
    };
    return [
      {
        collider: {
          id,
          departure: prepareSeparating(surface),
          distance: (
            a: IAutoMovieVector3,
            b: IAutoMovieVector3,
            t: number,
          ): number => {
            const bound: number = gap(a, b, root(t));
            if (bound > (radius ?? 0)) return bound;
            return segmentOf(bones(zero + t))(a, b).distance;
          },
          nearest: (
            a: IAutoMovieVector3,
            b: IAutoMovieVector3,
            t: number,
          ): IAutoMovieProjectileFirstContact.INearest => {
            const centre: IAutoMovieVector3 = root(t);
            const bound: number = gap(a, b, centre);
            if (bound > (radius ?? 0))
              return {
                distance: bound,
                point: centre,
                normal: { x: 0, y: 1, z: 0 },
              };
            const near: ReturnType<ReturnType<typeof nearestOf>> = nearestOf(
              bones(zero + t),
            )(a, b);
            return {
              distance: near.distance,
              point: near.point,
              normal: near.normal,
            };
          },
        },
        // The struck bone, with the same receiving-hand filter as the sweep.
        struck: (
          point: IAutoMovieVector3,
          t: number,
        ): IAutoMovieMotionHumanPropFlight.IStruck => ({
          kind: "person",
          subject,
          bone: nearestOf(bones(t))(point, point).bone,
        }),
        surface,
        shape: undefined,
      },
    ];
  };
}
