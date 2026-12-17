import { AutoMovieCorePhysicalProjectile } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectileFirstContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { Bound as HumanPropSweepCollidersBound } from "../../prop-contact/human-prop-sweep-colliders/Bound";
import type { ISurface as IHumanPropSweepCollidersSurface } from "../../prop-contact/human-prop-sweep-colliders/ISurface";
import type { Surface as HumanPropSweepCollidersSurface } from "../../prop-contact/human-prop-sweep-colliders/Surface";
import { culled as humanPropSweepCollidersCulled } from "../../prop-contact/human-prop-sweep-colliders/culled";
import { preparePointVelocity } from "../../prop-contact/human-prop-sweep-colliders/preparePointVelocity";
import { prepareSeparating } from "../../prop-contact/human-prop-sweep-colliders/prepareSeparating";
import { reach as humanPropSweepCollidersReach } from "../../prop-contact/human-prop-sweep-colliders/reach";
import { collectHumanGrips } from "../../prop-custody/collectHumanGrips";
import { carriers as humanPropSweepHandsCarriers } from "../human-prop-sweep-hands/carriers";
import { still as humanPropSweepHandsStill } from "../human-prop-sweep-hands/still";
import { until as humanPropSweepHandsUntil } from "../human-prop-sweep-hands/until";
import { prepareHumanPerformanceProjectileRoot } from "../prepareHumanPerformanceProjectileRoot";
import { prepareHumanPerformanceProp } from "../prepareHumanPerformanceProp";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import type { Collide as HumanPropSweepCollide } from "./Collide";
import type { ICarried as IHumanPropSweepCarried } from "./ICarried";
import type { IHandback as IHumanPropSweepHandback } from "./IHandback";
import type { IMet as IHumanPropSweepMet } from "./IMet";
import type { ISpan as IHumanPropSweepSpan } from "./ISpan";
import { distanceFromRoot } from "./distanceFromRoot";

/**
 * A prop's colliders, one a shape; none while the launcher carries it.
 */
export function prepareProp(
  self: IHumanPerformanceState,
  {
    prop: other,
    grips: prepared,
    driven,
  }: IAutoMovieMotionHumanPerformanceState.IPropState,
  launcher: string,
  radius: number | undefined,
  handback: IHumanPropSweepHandback | undefined,
): HumanPropSweepCollide {
  const { subject } = other;
  const shapes: readonly IAutoMoviePhysicalShape[] = other.shapes!;
  const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
    prepared ?? collectHumanGrips(self, subject, other);

  // What the next launcher holds as its launch ends this flight is that
  // launch's own instrument: a bat fitted to the incoming ball at the
  // strike. Its fitted approach owns the meeting, as a staged catch's
  // hands own theirs, so the sweep leaves the instrument out from the
  // launching action's start. Read as a collider, it closed the gap at
  // the horizon itself, each step a fresh read of the striker's fitted
  // arm (baseball pitch to bat stalled past three minutes).
  const handedBack: boolean =
    handback !== undefined &&
    grips.some(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.subject === handback.subject &&
        g.start <= handback.time &&
        g.end >= handback.time - 1e-6,
    );
  const reach: number = humanPropSweepCollidersReach(shapes);
  const extent: number = 2 * reach;
  const frame: ReturnType<typeof prepareHumanPerformanceProp> =
    prepareHumanPerformanceProp(self, subject);
  const velocity: ReturnType<
    typeof preparePointVelocity
  > = preparePointVelocity(frame);
  return (
    { zero, horizon, clear }: IHumanPropSweepSpan,
  ): readonly IHumanPropSweepMet[] => {
    // What the launcher holds or wears as the flight starts goes with the
    // launcher, who is no collider: a ball leaving a gun's muzzle starts
    // on the gun's own shape, and read as a collider the gun held the
    // sweep's step at the muzzle's zero gap, each step a fresh read of
    // the shooter's displayed pose (firearm_shot_launch ran 7 minutes).
    if (
      grips.some(
        (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
          g.subject === launcher && g.start <= zero && g.end >= zero - 1e-6,
      )
    )
      return [];
    // All shapes on this rigid prop share one placement at a sweep knot.
    // A moving holder can require a full seat and arm solve to place it.
    let last: number | undefined;
    let placedAtLast: IAutoMovieRigidTransform;
    function pose(t: number): IAutoMovieRigidTransform {
      if (last !== t) {
        placedAtLast = frame(zero + t);
        last = t;
      }
      return placedAtLast;
    }
    const end: number = zero + horizon;
    const drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined =
      driven?.at(end);
    // A prepared root writer takes precedence over any holder. The latest
    // writer that has begun by the sweep end covers any overlap with it.
    const independentlyMoving: boolean =
      drive !== undefined && zero < drive.end;
    const fixed: IAutoMovieRigidTransform | undefined = independentlyMoving
      ? undefined
      : humanPropSweepHandsStill(self, other, grips, zero, end);
    // A disjoint fixed prop cannot set the scan spacing for moving contacts.
    if (fixed !== undefined && clear?.(fixed.position, reach) === true)
      return [];
    // While a person holds or wears the prop, it lies within that person's
    // reach of their root and its own reach of the hand, twice its extent:
    // the same bounding-sphere reject the person's own collider uses, so a
    // flight far from the holder never reads the holder's pose for it.
    const carried: readonly IHumanPropSweepCarried[] =
      fixed === undefined && !independentlyMoving
        ? humanPropSweepHandsCarriers(
            self,
            other,
            grips,
            zero,
            end,
          ).map(
            (
              grip: IAutoMovieMotionHumanPerformanceState.IGrip,
            ): IHumanPropSweepCarried => ({
              grip,
              reach: readHumanPerformancePerson(self, grip.subject).performer
                .body.measure.stature,
              root: prepareHumanPerformanceProjectileRoot(
                self,
                grip.subject,
              ),
            }),
          )
        : [];
    const bound: HumanPropSweepCollidersBound = (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): number => {
      const holder: IHumanPropSweepCarried | undefined = carried.find(
        ({ grip }: IHumanPropSweepCarried): boolean =>
          grip.start <= zero + t && grip.end >= zero + t,
      );
      return holder === undefined
        ? -Infinity
        : distanceFromRoot(
            a,
            b,
            holder.root(zero + t),
            holder.reach,
          ) - extent;
    };
    return shapes.map((
      shape: IAutoMoviePhysicalShape,
      k: number,
    ): IHumanPropSweepMet => {
      const shaped: IAutoMovieProjectileFirstContact.ICollider =
        AutoMovieCorePhysicalProjectile.shapeCollider(
          `prop:${subject}:${k}`,
          shape,
          fixed ?? pose,
        );
      const placed: IAutoMovieProjectileFirstContact.ICollider =
        carried.length === 0
          ? shaped
          : humanPropSweepCollidersCulled(shaped, bound, radius ?? 0);

      // A moving prop's surface carries the point its frame carries.
      const surface: HumanPropSweepCollidersSurface = (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): IHumanPropSweepCollidersSurface => {
        const near: IAutoMovieProjectileFirstContact.INearest =
          placed.nearest(a, b, t);
        return {
          normal: near.normal,
          velocity: velocity(near.point, zero + t),
        };
      };
      const collider: IAutoMovieProjectileFirstContact.ICollider =
        fixed !== undefined
          ? placed
          : {
              ...placed,
              departure: prepareSeparating(surface),
            };
      return {
        collider: handedBack
          ? humanPropSweepHandsUntil(collider, handback!.start - zero)
          : collider,
        struck: (): IAutoMovieMotionHumanPropFlight.IStruck => ({
          kind: "prop",
          subject,
        }),
        surface: fixed === undefined ? surface : undefined,
        shape,
      };
    });
  };
}
