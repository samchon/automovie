import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

/**
 * Make a search for the nearest solid that prepares the solids of each rig once.
 *
 * The solids stand fixed in their links, so all touches of a play search the same
 * ones. The sound of one touch asks the same question for its matter and for its
 * edges, so the last answer of a rig is kept too.
 *
 * @returns The search. It keeps what it prepared as long as it is held itself.
 */
export function prepareSolidSearch(): AutoMovieKinematicsStagedSampling.SolidSearch {
  type Find = AutoMovieKinematicsStagedSampling.SolidReader;
  const known: Map<
    Parameters<AutoMovieKinematicsStagedSampling.SolidSearch>[0],
    Find
  > = new Map();
  return (rig): Find => {
    const held: Find | undefined = known.get(rig);
    if (held !== undefined) return held;
    const find: Find =
      AutoMovieKinematicsStagedSampling.prepareNearestSolid(rig);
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
