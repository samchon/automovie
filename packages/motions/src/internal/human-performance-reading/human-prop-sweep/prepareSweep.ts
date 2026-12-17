import {
  AutoMovieCoreAir,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareThinnest } from "../../prop-contact/human-prop-sweep-colliders/prepareThinnest";
import { prepareHumanProjectileWindow } from "../../prop-flight/prepareHumanProjectileWindow";
import type { IApproach as IHumanPropCatchHandsApproach } from "../../prop-interception/human-prop-catch-hands/IApproach";
import { handbackSides as humanPropSweepHandsHandbackSides } from "../human-prop-sweep-hands/handbackSides";
import { launched as humanPropSweepHandsLaunched } from "../human-prop-sweep-hands/launched";
import type { Collide as HumanPropSweepCollide } from "./Collide";
import type { IHandback as IHumanPropSweepHandback } from "./IHandback";
import type { IMet as IHumanPropSweepMet } from "./IMet";
import type { IResult as IHumanPropSweepResult } from "./IResult";
import type { ISpan as IHumanPropSweepSpan } from "./ISpan";
import { end as humanPropSweepEnd } from "./end";
import { preparePerson as humanPropSweepPreparePerson } from "./preparePerson";
import { prepareProp as humanPropSweepPrepareProp } from "./prepareProp";

/*
 * The one sweep of a flying prop (`HumanPropFlight`): its flight from a film
 * second against every person but the launcher, read on their displayed bones
 * at each second and passed over while a bound around their root shows them out
 * of reach (the bounding-sphere reject), the props that do not fly but those
 * the launcher holds or wears as the flight starts (they go with the launcher)
 * and, through its fitted approach, those a later launch that ends the flight
 * holds (a bat striking the incoming ball), and the floor, through the engine's
 * one resolver (`AutoMovieCorePhysicalProjectile.firstContact`). The step keeps the prop from
 * crossing the thinnest collider it may meet in one step, finger bones aside: a
 * finger is the stated blind spot. Displayed bones have no material speed
 * certificate here, so their colliders use the scan grid. The floor and a
 * stationary prop use the engine's fixed-collider certificate. A hull counts
 * by twice the depth of its vertices' centroid
 * inside it, the diameter of the largest ball about that point within it, which
 * no width of the hull is less than. A pass leaves the body it passes through
 * behind. A bounce separately names its resolved collider for the engine's
 * physical departure certificate; that collider stays eligible for later
 * entry.
 *
 * A prop that nothing grips, wears, mounts, tethers or moves over the sweep
 * stands in its frame at the sweep's start, a fixed frame whose shapes the
 * engine certifies a bounce's departure from by their supporting plane. A
 * person and a moving prop are opaque to the engine, so their own surface
 * motion classifies a contact at the sweep's start (Baraff 1989, SIGGRAPH,
 * "Analytical methods for dynamic simulation of non-penetrating rigid bodies":
 * colliding, resting or separating by the relative normal velocity): one the
 * prop leaves, its velocity relative to the surface's at the nearest point
 * pointing out along the normal, is no new impact, as Box2D's time of impact
 * treats a pair already touching (`b2TimeOfImpact`'s touching state), and the
 * pair is clear from the scan's own next grid second, where its gap is read
 * positive; an episode shorter than that step is the scan's stated blind spot.
 * A contact the prop does not leave stays a contact. A surface's velocity is
 * the central difference of its frame over a contact's time resolution
 * (`HumanPropOutcome.CONTACT_SECOND`), and the meeting carries it to the
 * bounce, which acts on the velocity relative to it.
 */

/**
 * Sweep a flight from a film second against everyone but the launcher, the
 * props that do not fly and the floor, leaving one collider behind.
 * Parameter self: The performance.
 * Parameter prop: The flying prop.
 * Parameter launcher: The launcher's subject, who is no collider.
 * Parameter radius: An opt-in spherical radius in metres. Its supplied projectile
 * travels by its centre. Absent, use the prop's point or tip.
 * Parameter captureHands: Gripping hands owned by a staged capture during their
 * final approach. The remaining body surfaces continue to participate.
 * Parameter handback: The later launch that ends this flight, when one does. The
 * props its performer holds at that launch are left out from the start of
 * the launching action, whose own fit owns the meeting, to the end of the
 * sweep, and the hands that hold or touch them through that action's
 * approach.
 * Returns: Of the film second of a flight's zero, the flight, the seconds
 * after its zero the film still runs, the id of a collider to leave out (the
 * body a pass goes through) and the collider whose existing support or
 * rebound contact the projectile is leaving, the first meeting, or null when
 * it meets nothing before the horizon, with the flight used to find it.
 * The engine checks later entry on a departing collider. A fixed level
 * roll resolves its supporting faces separately up to the edge. After
 * that instant it excludes only faces proven to recede for the whole fall.
 */
export function prepareSweep(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  launcher: string,
  radius?: number,
  captureHands: readonly IHumanPropCatchHandsApproach[] = [],
  handback?: IHumanPropSweepHandback,
): (
  zero: number,
  projectile: IAutoMovieProjectile,
  horizon: number,
  leave: string | undefined,
  departing?: string,
  supporting?: ReadonlySet<string>,
) => IHumanPropSweepResult {
  const ground: IHumanPropSweepMet = {
    collider: AutoMovieCorePhysicalProjectile.planeCollider(
      "ground",
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ),
    struck: (): IAutoMovieMotionHumanPropFlight.IStruck => ({
      kind: "ground",
    }),
    surface: undefined,
    shape: undefined,
  };
  // A later launch's touching hands (a deliberate deflection) and the hands
  // holding its instrument (a racket's grip) are left to that launch through
  // its action, as a staged catch's hands are: its fit owns the meeting of
  // the instrument and the hand that carries it.
  const approaches: readonly IHumanPropCatchHandsApproach[] =
    handback === undefined
      ? captureHands
      : [
          ...captureHands,
          ...humanPropSweepHandsHandbackSides(self, handback).map(
            (side: AutoMovieHumanSide): IHumanPropCatchHandsApproach => ({
              subject: handback.subject,
              side,
              start: handback.start,
              end: handback.time,
            }),
          ),
        ];
  const people: readonly HumanPropSweepCollide[] = self.people
    .filter(
      ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
        performer.subject !== launcher,
    )
    .map(
      (person: IAutoMovieMotionHumanSegment.IPerson): HumanPropSweepCollide =>
        humanPropSweepPreparePerson(self, person, approaches, radius),
    );
  const props: readonly HumanPropSweepCollide[] = self.props
    .filter(
      ({
        prop: other,
      }: IAutoMovieMotionHumanPerformanceState.IPropState): boolean =>
        other.subject !== prop.subject &&
        other.shapes !== undefined &&
        !humanPropSweepHandsLaunched(self, other.subject),
    )
    .map(
      (
        state: IAutoMovieMotionHumanPerformanceState.IPropState,
      ): HumanPropSweepCollide =>
        humanPropSweepPrepareProp(self, state, launcher, radius, handback),
    );
  const tip: IAutoMovieVector3 | undefined =
    radius === undefined ? prop.points["tip"]?.point : undefined;
  // Every orientation of the tail fits in this sphere about the leading end.
  const envelope: number = tip === undefined
    ? (radius ?? 0)
    : AutoMovieCoreVector3.length(tip);
  const thinnest: ReturnType<typeof prepareThinnest> =
    prepareThinnest(self, launcher);
  return (
    zero: number,
    projectile: IAutoMovieProjectile,
    horizon: number,
    leave: string | undefined,
    departing?: string,
    supporting?: ReadonlySet<string>,
  ): IHumanPropSweepResult => {
    const span: IHumanPropSweepSpan = {
      zero,
      horizon,
      clear: prepareHumanProjectileWindow(projectile, horizon, envelope),
    };
    const met: readonly IHumanPropSweepMet[] = [
      ground,
      ...people.flatMap((
        collide: HumanPropSweepCollide,
      ): readonly IHumanPropSweepMet[] => collide(span)),
      ...props.flatMap((
        collide: HumanPropSweepCollide,
      ): readonly IHumanPropSweepMet[] => collide(span)),
    ].filter(
      ({ collider }: IHumanPropSweepMet): boolean =>
        collider === ground.collider ||
        (collider.id !== leave && !supporting?.has(collider.id)),
    );
    const contact: AutoMovieCorePhysicalProjectile.IFlightContact =
      AutoMovieCorePhysicalProjectile.firstContactFlight(
        projectile,
        met.map(
          ({
            collider,
          }: IHumanPropSweepMet): IAutoMovieProjectileFirstContact.ICollider => collider,
        ),
        { start: 0, end: horizon },
        {
          radius: radius ?? 0,
          ...(tip === undefined ? {} : { tail: tip }),
          ...(departing === undefined ? {} : { departing }),
          thickness: thinnest(
            met.flatMap(
              (
                { shape }: IHumanPropSweepMet,
              ): readonly IAutoMoviePhysicalShape[] =>
                shape === undefined ? [] : [shape],
            ),
          ),
        },
      );
    const { hit, projectile: flown }: AutoMovieCorePhysicalProjectile.IFlightContact =
      contact;
    if (hit === null) return { projectile: flown, meeting: null };
    const id: string = hit.collider!;
    const { struck, surface }: IHumanPropSweepMet = met.find(
      ({ collider }: IHumanPropSweepMet): boolean => collider.id === id,
    )!;

    // A moving surface's velocity at the contact, which the bounce leaves
    // relative to; the floor and a prop standing still are at rest.
    const state: IAutoMovieProjectileState =
      AutoMovieCoreAir.prepareProjectile(flown)(hit.time);
    return {
      projectile: flown,
      meeting: {
        hit,
        struck: struck(hit.point, zero + hit.time),
        collider: id,
        ...(surface === undefined
          ? {}
          : {
              surface: surface(state.position, humanPropSweepEnd(state, tip), hit.time)
                .velocity,
            }),
      },
    };
  };
}
