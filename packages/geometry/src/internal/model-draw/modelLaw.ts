import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";
import { modelArithmetic } from "./modelArithmetic";

/** The formula of a measured relation, read over the numbers of its inputs in their stated units. */
export function modelLaw(
  law: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelLaw>,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  const inputs: ReadonlyMap<string, IModelMeasure> = new Map(
    law.inputs.map(({ dimension, unit }) => {
      const measure: IModelMeasure = read(dimension);
      if (measure.unit !== unit)
        throw new RangeError(`${law.source} reads ${dimension} in ${unit || "a ratio"}`);
      return [dimension, { value: measure.value }];
    }),
  );
  const { value } = modelArithmetic(law.value, ({ model, dimension }) => {
    const input: IModelMeasure | undefined = model ? undefined : inputs.get(dimension);
    if (!input)
      throw new RangeError(`${dimension} is no input of ${law.source}`);
    return input;
  });
  return { value, unit: law.unit };
}
