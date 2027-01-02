import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { ILevelRegion } from "./ILevelRegion";
import type { ILevelSide } from "./ILevelSide";
import type { IMassBurden } from "./IMassBurden";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { listRegionCorners } from "./listRegionCorners";
import { measureMassSupport } from "./measureMassSupport";
import { readPressure } from "./readPressure";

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
 * @param pressure The same sided sample when only the turn or preferred footprint changes.
 * @param defer Keep a round search for later if its projection origin is private.
 *   Only this callback determines the deferred result type. Without it the outline is eager.
 * @returns `null` where no place helps, or none is bounded.
 */
export function outlineMassRegion<Later extends () => unknown = never>(
  stretch: IMassStretch,
  second: number,
  side: AutoMovieCompilerSide,
  centre: IAutoMovieVector3,
  change: IAutoMovieVector3,
  turning: IAutoMovieVector3,
  burdens: readonly IMassBurden[],
  habit: boolean,
  { frame, gravity, fall, tolerance, close, search, work }: IMassWorld,
  round?: Parameters<typeof measureMassSupport>[3] | measureMassSupport.IRoundSides,
  pressure: ReturnType<typeof readPressure> = readPressure(stretch, second, side, centre, burdens, frame),
  defer?: (read: () => ILevelRegion | null, origin: IAutoMovieVector3) => Later | undefined,
): ILevelRegion | null | NoInfer<Later> {
  const { mass } = stretch.source;
  const { own, force, moment, fixed, contacts } = pressure;
  work?.debit("operations", contacts.reduce((sum, { corners }) => sum + corners.length, 1));
  const props: Parameters<typeof measureMassSupport.edges>[0] = {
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
  };
  // A supplied reader can expose its corner reads through getters.
  const result: ReturnType<typeof measureMassSupport.edges<Later>> = typeof round === "function"
    ? measureMassSupport(props, search, false, round)
    : measureMassSupport.edges<Later>(
        props, search, round,
        defer && !work && habit ? (read, origin) => defer(() => project(read()), origin) : undefined,
      );
  if (typeof result === "function") return result;
  return result.value ? project(result.value.edges) : null;

  function project(edges: AutoMovieKinematicsMassSupport.ISupport["edges"]): ILevelRegion | null {
    if (!edges.length) return null;
    // The load moves by less than the mass, because what is fixed stays.
    const load: number = mass * (fall + change.y) - frame.enter(force).y;
    const part: number = load > 0 ? Math.max(OWN, 1 - fixed / load) : 1;
    const sides: readonly ILevelSide[] = edges.flatMap(
      ({ normal, most }): readonly ILevelSide[] => {
        const { x, y, z }: IAutoMovieVector3 = frame.enter(normal);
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
        // The projected sides hold plain numbers. Keep pair order and test them without suffix copies.
        corners ??= listRegionCorners(sides, close, typeof round !== "function" && typeof close === "number");
        return corners;
      },
    };
  }
}

/** Level part of the direction of a side below which it bounds no level place. */
const UPRIGHT: number = 1e-6;

/** Least part of the load that has to come from the mass itself, for its place to move the load. */
const OWN: number = 1e-3;
