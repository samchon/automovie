import type { ILevelContact } from "./ILevelContact";
import type { ILevelPhase } from "./ILevelPhase";

/**
 * Leave out the support of a light thing that lies on another level than the contacts of
 * the bodies.
 *
 * While both touch it, such a support lets the weight of the thing pass over little by
 * little. Without it the bodies bear the thing at once, and the point where the whole
 * load presses jumps by at most `mu (a + g) |e_mu - e| / (m g)`, `e_mu` the point where
 * the thing pressed by itself. The other contacts then bear everything, so the movement
 * stays valid. It is done where that jump is below the tolerance from the farthest
 * corner of what is left.
 *
 * @returns The contacts of each phase without such supports.
 */
export function dropLightSupports(
  phases: readonly Phase[],
  gravity: number,
  tolerance: number,
): readonly (readonly ILevelContact[])[] {
  const light: (relation: number, phase: number) => boolean = (
    relation,
    phase,
  ) => {
    const bears = (index: number): boolean => phases[index]?.contacts.some((
      one,
    ) => one.relation === relation) ===
      true;
    let first: number = phase;
    let last: number = phase;
    while (bears(first - 1)) --first;
    while (bears(last + 1)) ++last;
    const joins = [
      ...phases[first]!.joins.filter(({ mass }) => mass > 0),
      ...(phases[last + 1]?.joins.filter(({ mass }) => mass < 0) ?? []),
    ];
    return joins.length > 0 && joins.every(({ mass, centre, acceleration }) => phases.slice(first, last + 1).every((
      { contacts, source },
    ) => {
      const others: readonly ILevelContact[] = contacts.filter((one) => one.relation !== relation);
      const lift: number = acceleration.y + gravity;
      return others.length > 0 && others.every(({ corners }) => corners.every((
        corner,
      ) => {
        const drop: number = lift > 0 ? (centre.y - corner.y) / lift : 0;
        const far: number = Math.hypot(centre.x - drop * acceleration.x - corner.x, centre.z - drop * acceleration.z - corner.z);
        return Math.abs(mass) * lift * far < tolerance * source.mass * gravity;
      }));
    }));
  };
  return phases.map(({ contacts }, phase) => {
    const heights: readonly number[] = contacts.flatMap(({ corners }) =>
      corners.map(({ y }) => y),
    );
    if (Math.max(...heights) - Math.min(...heights) <= tolerance)
      return contacts;
    const kept: readonly ILevelContact[] = contacts.filter(
      ({ relation }) => !light(relation, phase),
    );
    return kept.length ? kept : contacts;
  });
}

/** What is needed of a phase before its contacts are known to be level. */
type Phase = Pick<ILevelPhase, "contacts" | "joins" | "source">;
