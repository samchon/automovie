import { nearestSolid } from "./nearestSolid";

/**
 * Make a {@link nearestSolid} that prepares the solids of each rig once.
 *
 * The solids stand fixed in their links, so all touches of a play search the same
 * ones. The sound of one touch asks the same question for its matter and for its
 * edges, so the last answer of a rig is kept too.
 *
 * @returns The search. It keeps what it prepared as long as it is held itself.
 */
export function prepareSolidSearch(): typeof nearestSolid {
  type Find = ReturnType<typeof nearestSolid>;
  const known: Map<Parameters<typeof nearestSolid>[0], Find> = new Map();
  return (rig): Find => {
    const held: Find | undefined = known.get(rig);
    if (held !== undefined) return held;
    const find: Find = nearestSolid(rig);
    let last: { readonly asked: Parameters<Find>; readonly answer: ReturnType<Find> } | null = null;
    const kept: Find = (sample, point): ReturnType<Find> => {
      if (last === null || last.asked[0] !== sample || last.asked[1] !== point)
        last = { asked: [sample, point], answer: find(sample, point) };
      return last.answer;
    };
    known.set(rig, kept);
    return kept;
  };
}
