import type { IAutoMovieHumanHeadNeckCurves } from "@automovie/interface";

import { AutoMovieHumanHeadNeckBase } from "../../../generation/AutoMovieHumanHeadNeckBase";
import { humanHeadNeckBaseCreate } from "../head-neck-base/humanHeadNeckBaseCreate";

/**
 * Close the unresolved lower-radius family, preserving refusal without
 * replacing the available normal original.
 */
export function humanHeadNeckCurvesClose(
  definition: IAutoMovieHumanHeadNeckCurves.IDefinition,
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieHumanHeadNeckCurves.IOutput {
  const {
    input,
    template,
    extents,
    bottom: first,
    band: [lower, upper],
  }: IAutoMovieHumanHeadNeckCurves.IDefinition = definition;
  if (
    input.base.girth <= 0 ||
    first >= lower ||
    input.base.suprasternaleHeight >= lower ||
    input.base.cervicaleHeight < lower ||
    Math.max(input.base.cervicaleHeight, input.base.sideNeckPointHeight) >
      upper
  )
    throw new Error(
      "Neck lower family has no compatible band with its unchanged named base heights",
    );
  const baseStarted: number = performance.now();
  const base: ReturnType<typeof AutoMovieHumanHeadNeckBase.create> =
    humanHeadNeckBaseCreate(
      input,
      template,
      extents,
      first,
      lower,
      upper,
      work,
    );
  if (work !== undefined) work.baseSolve += performance.now() - baseStarted;
  return {
    ...base,
    baseDatums: {
      cervicaleOrigin: input.base.cervicaleOrigin,
      priorCervicaleOrigin: input.base.priorCervicaleOrigin,
    },
    bottom: first,
    band: definition.band,
    planeOrigin: definition.planeOrigin,
    planeNormal: definition.planeNormal,
    lateral: definition.lateral,
    extents,
    normalMeasured: definition.normalMeasured,
    slope: definition.slope,
  };
}
