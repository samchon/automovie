import type {
  IAutoMovieRigCoupling,
  IAutoMovieRigLink,
} from "@automovie/interface";

import { HUMAN_JOINT_SUM_LIMITS } from "../humanoid-rom/HUMAN_JOINT_SUM_LIMITS";
import { HUMAN_JOINT_TURNS } from "../humanoid-rom/HUMAN_JOINT_TURNS";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { PreparedFigureTurns } from "./PreparedFigureTurns";
import { figureTurn } from "./figureTurn";

/**
 * The limits that several joints of the shared tables keep together, and the turns that come with a bend.
 *
 * @param ranges The ranges of the joints of this body, by the name of the bone.
 */
export function figureCouplings(
  links: readonly IAutoMovieRigLink[],
  ranges: Readonly<Partial<Record<string, IHumanJointLimits>>>,
  prepared?: PreparedFigureTurns,
): readonly IAutoMovieRigCoupling[] {
  const ids: ReadonlySet<string> = new Set(links.map(({ id }) => id));
  const turns: readonly IAutoMovieRigCoupling[] = HUMAN_JOINT_TURNS.flatMap(
    ({ bone, axis }) => {
      const limits = ranges[bone];
      const turn = limits && ids.has(bone)
        ? figureTurn(bone, axis, limits, prepared)
        : null;
      return turn?.coupling ? [turn.coupling] : [];
    },
  );
  const sums: readonly IAutoMovieRigCoupling[] = HUMAN_JOINT_SUM_LIMITS.map((
    { of, least, most },
    index,
  ): IAutoMovieRigCoupling => {
    const terms = of.filter(({ bone }) => ids.has(bone));
    return {
      type: "sum",
      id: `sum.${index}`,
      terms: terms.map(({ bone, axis, weight }) => ({ coordinate: { of: bone, axis }, factor: weight })),
      range: { least, most },
    };
  });
  return [...sums, ...turns];
}
