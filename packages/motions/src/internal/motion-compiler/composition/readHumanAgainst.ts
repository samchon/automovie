import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgainst,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanStruck } from "./IHumanStruck";
import { readHumanStruck } from "./readHumanStruck";

/**
 * Read whether a fact of another placed action holds, once, as the answering
 * action is entered.
 *
 * A struck region lies on the head when the performer's body anchors it to the
 * head, and is median when its name carries no side of the body.
 *
 * @param context The performer and the placed actions.
 * @param fact What is asked of the other action.
 * @param path The fact's address, for the findings.
 * @returns Whether it holds, or the finding that keeps it from being read.
 */
export function readHumanAgainst(
  context: Pick<IAutoMovieMotionHumanActionContext, "action" | "subject" | "offset" | "body">,
  fact: IAutoMovieMotionHumanAgainst,
  path: string,
): IAutoMovieResult<boolean, IAutoMovieMotionError, null> {
  if (fact.type === "strikes") {
    const struck: ReturnType<typeof readHumanStruck> = readHumanStruck(
      context,
      fact.against,
      `${path}.against`,
    );
    if (!struck.success) return struck;
    const { region }: IHumanStruck = struck.value;
    return {
      success: true,
      value:
        fact.region === "head"
          ? context.body.surfaces.regions[region]?.bone === "head"
          : !/(Left|Right)$/.test(region),
    };
  }
  const placed: ReturnType<typeof context.action> = context.action(fact.against);
  if (!placed.success) return placed;
  const { blade, taken }: { blade?: string; taken?: boolean } = placed.value.params;
  return {
    success: true,
    value: fact.type === "wields" ? blade !== undefined : taken === true,
  };
}
