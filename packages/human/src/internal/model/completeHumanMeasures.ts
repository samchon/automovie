import type {
  AutoMovieBodySide,
  IAutoMovieHumanError,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { IHumanFootFrame } from "../body-anatomy/IHumanFootFrame";
import type { IHumanHandMeasures } from "../body-anatomy/IHumanHandMeasures";
import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";

/**
 * Head, hands and feet of a person with every measure that was left out, the likeliest
 * one given all the stated ones. The arms and the legs are completed where one of the two is stated. A
 * stated value stays as it is, also a faulty one, so admission can name it.
 */
export function completeHumanMeasures(
  { body, head, extremities }: Pick<IAutoMovieHumanInput.IParameters, "body" | "head" | "extremities">,
  findings?: IAutoMovieHumanError[],
): Required<Pick<IAutoMovieHumanParameters, "head" | "extremities">> {
  // The laws of the body and the head read each measure as one that may be absent.
  const stated: IAutoMovieHumanParameters = {
    body,
    head: head ?? {},
    extremities: extremities ?? {},
  } as IAutoMovieHumanParameters;
  const definition: IHumanBodyDefinition = humanBodyAnatomyPrepare(stated);
  const hand = (
    side: AutoMovieBodySide,
  ): NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] => {
    const { length, palm, thumb, breadth }: IHumanHandMeasures = definition.hand(
      side,
    );
    return {
      handLength: length,
      palmLength: palm,
      thumbLength: thumb,
      handBreadth: breadth,
    };
  };
  const foot = (
    side: AutoMovieBodySide,
  ): NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] => {
    const { length, breadth, ankle }: IHumanFootFrame.IDimensions = definition.foot(
      side,
    );
    return { footLength: length, footBreadth: breadth, ankleHeight: ankle };
  };
  const resolvedHead: IAutoMovieHumanParameters["head"] = humanHeadAnatomyResolve(
    stated,
    definition.measures,
    findings,
  );
  if (stated.head.mandibularProtrusion === undefined)
    delete resolvedHead.mandibularProtrusion;
  return {
    head: fill(stated.head, resolvedHead),
    extremities: fill(stated.extremities, {
      hands: { left: hand("left"), right: hand("right") },
      feet: { left: foot("left"), right: foot("right") },
      ...(stated.extremities!.arms !== undefined && { arms: { left: definition.arm("left"), right: definition.arm("right") } }),
      ...(stated.extremities!.legs !== undefined && { legs: { left: definition.leg("left"), right: definition.leg("right") } }),
    }),
  };
}

/** The stated value, with the likely one wherever nothing is stated. */
function fill<T>(stated: unknown, likely: T): T {
  if (stated === undefined) return likely;
  if (!isRecord(stated) || !isRecord(likely)) return stated as T;
  const filled: Record<string, unknown> = { ...stated };
  for (const [key, value] of Object.entries(likely))
    filled[key] =
    fill(stated[key], value);
  return filled as T;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
