import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IWrench } from "../motion-measuring/IWrench";
import type { ILevelRegion } from "./ILevelRegion";
import type { ILevelSide } from "./ILevelSide";
import type { IMassBurden } from "./IMassBurden";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { listRegionCorners } from "./listRegionCorners";
import { measureMassSupport } from "./measureMassSupport";
import { placeStretchContacts } from "./placeStretchContacts";
import { sumAppliedForces } from "./sumAppliedForces";

/**
 * Outline where a common mass can be at one second, so that its contacts bear it.
 *
 * What is applied at a place of its own counts there, so a load ahead moves the region back.
 *
 * @param centre About where the mass is, in level axes.
 * @param change Acceleration that its contacts give it, in level axes.
 * @param turning Moment that its limbs ask for, newton metres in level axes.
 * @param habit Whether only the parts count that are pressed by habit.
 * @param round A reader of round cone outlines prepared for this movement.
 * @returns `null` where no place helps, or none is bounded.
 */
export function outlineMassRegion(
  stretch: IMassStretch,
  second: number,
  side: AutoMovieCompilerSide,
  centre: Vector,
  change: Vector,
  turning: Vector,
  burdens: readonly IMassBurden[],
  habit: boolean,
  { frame, gravity, fall, tolerance, close, search }: IMassWorld,
  round?: Parameters<typeof measureMassSupport>[3],
): ILevelRegion | null {
  const { mass, applied } = stretch.source;
  const own: Vector = frame.leave(centre);
  let { force, moment }: IWrench = sumAppliedForces(applied, second, side, own);
  // The upright part of what presses at a place of its own, and does not move with the mass.
  let fixed: number = applied.reduce(
    (sum, one) => (one.at
      ? sum - frame.enter(sumAppliedForces([one], second, side, own).force).y
      : sum),
    0,
  );
  for (const burden of burdens) {
    const push: Vector = frame.leave(burden.force);
    force = V.add(force, push);
    if (!burden.place) continue;
    moment =
      V.add(moment, V.cross(V.subtract(frame.leave(burden.place), own), push));
    fixed -= burden.force.y;
  }
  const contacts: readonly AutoMovieKinematicsMassSupport.IContact[] = placeStretchContacts(
    stretch,
    second,
    side,
  );
  const { value } = measureMassSupport(
    {
      mass,
      gravity,
      centre: own,
      acceleration: frame.leave(change),
      turning: frame.leave(turning),
      force,
      moment,
      contacts: habit
        ? contacts.map((contact) => ({
            ...contact,
            corners: contact.habit ?? contact.corners,
          }))
        : contacts,
      tolerance,
      loads: false,
    },
    search,
    false,
    round,
  );
  if (!value?.edges.length) return null;
  // The load moves by less than the mass, because what is fixed stays.
  const load: number = mass * (fall + change.y) - frame.enter(force).y;
  const part: number = load > 0 ? Math.max(OWN, 1 - fixed / load) : 1;
  const sides: readonly ILevelSide[] = value.edges.flatMap(
    ({ normal, most }): readonly ILevelSide[] => {
      const { x, y, z }: Vector = frame.enter(normal);
      const length: number = Math.sqrt(x * x + z * z);
      if (length < UPRIGHT) return [];
      const here: number = (x * centre.x + z * centre.z) / length;
      const reach: number = (most - y * centre.y) / length;
      return [
        {
          x: x / length,
          z: z / length,
          most: here + (reach - here) / part,
        },
      ];
    },
  );
  if (!sides.length) return null;
  let corners: ILevelRegion["corners"] | undefined;
  return {
    sides,
    get corners() {
      corners ??= listRegionCorners(sides, close);
      return corners;
    },
  };
}

/** Level part of the direction of a side below which it bounds no level place. */
const UPRIGHT: number = 1e-6;

/** Least part of the load that has to come from the mass itself, for its place to move the load. */
const OWN: number = 1e-3;
