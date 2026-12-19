import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieArticulationSite,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanObjectAffordanceReader } from "./IHumanObjectAffordanceReader";
import { readObjectArticulateSite as readHumanObjectArticulateSite } from "../motion-compiler/film/readObjectArticulateSite";
import { readHumanObjectArticulation } from "./readHumanObjectArticulation";

/** Bind rest, externally posed, and articulated views of one prop affordance. */
export function prepareHumanObjectAffordance(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IHumanObjectAffordanceReader {
  const index: number = prop.affordances?.findIndex(
    (site: IAutoMovieAffordance): boolean => site.id === id,
  ) ?? -1;
  const rest: IAutoMovieAffordance | undefined = prop.affordances?.[index];
  const articulate: IAutoMovieMotionHumanProp["articulate"] = prop.articulate;
  const ordered: boolean =
    articulate?.site !== undefined && prop.articulateSite === undefined;
  function posed(
    affordances: readonly IAutoMovieAffordance[],
  ): IAutoMovieAffordance | undefined {
    const indexed: IAutoMovieAffordance | undefined = ordered
      ? affordances[index]
      : undefined;
    return indexed?.id === id
      ? indexed
      : affordances.find(
          (site: IAutoMovieAffordance): boolean => site.id === id,
        );
  }
  if (articulate === undefined) return { rest, posed, articulated: undefined };
  const narrow: IAutoMovieMotionHumanProp["articulateSite"] =
    readHumanObjectArticulateSite(prop);
  const selected: ReturnType<NonNullable<IAutoMovieArticulationSite["select"]>> | undefined =
    narrow?.select?.(id);
  return {
    rest,
    posed,
    articulated: (
      travel: Readonly<Record<string, number>>,
      report?: (finding: IAutoMovieArchetypeError) => void,
    ): IAutoMovieAffordance | undefined => {
      if (selected === undefined) {
        const projected: IAutoMovieAffordance | undefined = narrow?.call(prop, id, travel);
        if (projected !== undefined) return projected;
      }
      const site: IAutoMovieResult<IAutoMovieAffordance | null, IAutoMovieArchetypeError> | undefined =
        selected?.(travel);
      const model: IAutoMovieMotionHumanProp.ArticulationResult | undefined =
        site === undefined ? readHumanObjectArticulation(prop, travel) : undefined;
      if (report !== undefined) {
        const result: IAutoMovieResult<unknown, IAutoMovieArchetypeError> =
          site === undefined ? model! : site;
        for (const warning of result.warnings ?? []) report(warning);
        if (!result.success) for (const error of result.errors) report(error);
      }
      return site === undefined ? posed(model!.value.affordances) : (site.value ?? undefined);
    },
  };
}
