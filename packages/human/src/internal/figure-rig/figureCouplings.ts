import { AutoMovieGeometryHumanoidRomOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigCoupling,
  IAutoMovieRigLink,
} from "@automovie/interface";

/** The limits that several joints of the shared table of ranges keep together. */
export function figureCouplings(
  links: readonly IAutoMovieRigLink[],
): readonly IAutoMovieRigCoupling[] {
  const ids: ReadonlySet<string> = new Set(links.map(({ id }) => id));
  return AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_SUM_LIMITS.map((
    { of, by, bounds },
    index,
  ): IAutoMovieRigCoupling => {
    const [bound] = bounds;
    if (by !== undefined || bounds.length !== 1 || bound === undefined)
      throw new Error("A rig holds no sum whose bounds follow another sum.");
    const terms = of.filter(({ bone }) => ids.has(bone));
    return {
      type: "sum",
      id: `sum.${index}`,
      terms: terms.map(({ bone, axis, weight }) => ({ coordinate: { of: bone, axis }, factor: weight })),
      range: { least: bound.min, most: bound.max },
    };
  });
}
