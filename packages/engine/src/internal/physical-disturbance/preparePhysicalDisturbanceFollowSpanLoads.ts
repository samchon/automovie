import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { preparePhysicalSupportSpanContactsLoads } from "../physical-support/preparePhysicalSupportSpanContactsLoads";

/**
 * Prepare the planted foot vertices' load shares under a moving pivot.
 *
 * The vertices and their load program are prepared at each contact change;
 * only the pivot changes the shares between changes.
 */
export function preparePhysicalDisturbanceFollowSpanLoads(
  input: AutoMovieEnginePhysicalDisturbanceFollow.ISpanInput,
): (t: number, pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor) =>
  Record<string, number> {
  const readers = input.contacts.map(({ outlines }) => {
    const contacts: AutoMovieEnginePhysicalSupportSpanContacts.IContact[] = [];
    const ranges = outlines.map(({ bone, points }) => {
      const first: number = contacts.length;
      for (const point of points) contacts.push({ bone, points: [point] });
      return { bone, first, end: contacts.length };
    });
    const sharesAt = preparePhysicalSupportSpanContactsLoads(
      contacts,
    );
    return (pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor) => {
      const shares = sharesAt(pivot);
      return Object.fromEntries(
        ranges.map(({ bone, first, end }): [string, number] => {
          let weight: number = 0;
          for (let i: number = first; i < end; ++i) weight += shares[i]!.share;
          return [bone, weight];
        }),
      );
    };
  });
  const after = prepareFirstAfter(
    input.contacts.length,
    (index: number): number => input.contacts[index]!.start,
  );
  return (t, pivot) => readers[Math.max(0, after(t) - 1)]!(pivot);
}
