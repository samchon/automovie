import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareProjectileDragDeparture } from "./projectileDragDeparture";
import { AutoMovieEngineAir } from "../AutoMovieEngineAir";

/*
 * Prepare departure from one already resolved fixed-plane contact, or from a
 * fixed convex shape's contact through its supporting plane there: the shape
 * lies behind that plane, so its actual gap is never below the plane's, and
 * outward motion that clears the plane clears the shape.
 *
 * The opt-in id identifies that initial episode. Without it, or with a rotating
 * tail whose normal extent is not classified, the caller keeps ordinary
 * initial-contact reporting. No signed gap is relaxed.
 *
 * For a point or a fixed-attitude tail, normal clearance differs from the
 * centre's normal position only by a constant. Without drag, constant normal
 * acceleration makes outward motion monotone or gives it one maximum.
 *
 * A positive gap is a physical witness, not a time nudge. With inward gravity
 * the ballistic apex bounds the outward part. Search toward that single maximum
 * until a clear instant is found or adjacent binary64 times prevent further
 * refinement; the resolver still owns its unchanged scan and twenty-four TOI
 * bisections after this witness. With drag, the trajectory owner supplies its
 * actual Hermite intervals. Only intervals whose three projected derivative
 * controls are nonnegative may lead to a measured clearance witness. An
 * uncertain interval preserves initial contact; the differential equation alone
 * never certifies departure.
 */
export function prepareProjectilePlaneDeparture(
  id: string,
  normal: IAutoMovieVector3,
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
): (
  contact: IAutoMovieResolveContactEvents.IInitialContact,
) => IAutoMovieResolveContactEvents.IDeparture | undefined {
  if (
    options.departing !== id ||
    (options.tail !== undefined && projectile.attitude?.kind !== "fixed")
  )
    return (): undefined => undefined;
  if (projectile.drag !== undefined) {
    const dragged: (
      contact: IAutoMovieResolveContactEvents.IInitialContact,
    ) => IAutoMovieResolveContactEvents.IDeparture | undefined =
      prepareProjectileDragDeparture(normal, projectile);
    return (
      contact: IAutoMovieResolveContactEvents.IInitialContact,
    ): IAutoMovieResolveContactEvents.IDeparture | undefined =>
      contact.end <= contact.start || contact.start < 0 || contact.gap === Infinity
        ? undefined
        : dragged(contact);
  }
  const acceleration: number = AutoMovieEngineVector3.dot(
    projectile.gravity,
    normal,
  );
  return (
    contact: IAutoMovieResolveContactEvents.IInitialContact,
  ): IAutoMovieResolveContactEvents.IDeparture | undefined => {
    if (contact.end <= contact.start || contact.gap === Infinity)
      return undefined;
    const speed: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineAir.projectileAt(projectile, contact.start).velocity,
      normal,
    );
    if (speed < 0 || (speed === 0 && acceleration <= 0)) return undefined;
    if (acceleration >= 0) return { kind: "no-entry" };

    const apex: number = contact.start - speed / acceleration;
    const end: number = Math.min(contact.end, apex);
    if (end === Infinity || end <= contact.start) return undefined;
    const endGap: number = contact.at(end);
    if (endGap !== Infinity && endGap > 0)
      return { kind: "clearance", time: end };
    const endSpeed: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineAir.projectileAt(projectile, end).velocity,
      normal,
    );

    if (endSpeed >= 0)
      return end === contact.end ? { kind: "no-entry" } : undefined;

    let lo: number = contact.start;
    let hi: number = end;
    for (;;) {
      const t: number = lo + (hi - lo) / 2;
      if (t <= lo || t >= hi) return undefined;
      const gap: number = contact.at(t);
      if (gap !== Infinity && gap > 0)
        return { kind: "clearance", time: t };
      const velocity: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineAir.projectileAt(projectile, t).velocity,
        normal,
      );

      if (velocity > 0) lo = t;
      else hi = t;
    }
  };
}
