import type {
  IAutoMovieRigCoupling,
  IAutoMovieRigLink,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import { figureTurn } from "./figureTurn";
import { DEFAULT_HUMANOID_SUM_LIMITS } from "../humanoid-rom/DEFAULT_HUMANOID_SUM_LIMITS";
import { DEFAULT_HUMANOID_TURNS } from "../humanoid-rom/DEFAULT_HUMANOID_TURNS";

/** The limits that several joints of the shared tables keep together, and the turns that come with a bend. */
export function figureCouplings(
  links: readonly IAutoMovieRigLink[],
): readonly IAutoMovieRigCoupling[] {
  const ids: ReadonlySet<string> = new Set(links.map(({ id }) => id));
  const turns: readonly IAutoMovieRigCoupling[] = DEFAULT_HUMANOID_TURNS.flatMap(({ bone, axis }) => {
    const limits = AutoMovieHumanDefaultHumanoidRom[bone];
    const turn = limits && ids.has(bone) ? figureTurn(bone, axis, limits) : null;
    return turn ? [turn.coupling] : [];
  });
  const sums: readonly IAutoMovieRigCoupling[] = DEFAULT_HUMANOID_SUM_LIMITS.map((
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
  return [...sums, ...turns];
}
