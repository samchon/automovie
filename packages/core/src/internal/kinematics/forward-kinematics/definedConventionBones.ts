import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Keep authored key order and drop entries with undefined values. */
export function definedConventionBones<T>(
  table: Partial<Record<AutoMovieHumanoidBone, T>>,
): AutoMovieHumanoidBone[] {
  return (Object.keys(table) as AutoMovieHumanoidBone[]).filter(
    (bone: AutoMovieHumanoidBone): boolean => table[bone] !== undefined,
  );
}
