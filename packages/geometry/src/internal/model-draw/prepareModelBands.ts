import type { IModelMeasure } from "./IModelMeasure";
import type { IModelRange } from "./IModelRange";
import { modelBand } from "./modelBand";

/** Read each declared range of one draw once, however many candidates ask for it. */
export function prepareModelBands(
  constants?: Map<object, IModelMeasure>,
): (input: Parameters<typeof modelBand>[0]) => IModelRange {
  const prepared: Map<object, IModelRange> = new Map();
  return (input: Parameters<typeof modelBand>[0]): IModelRange => {
    let range: IModelRange | undefined = prepared.get(input);
    if (range === undefined) {
      range = modelBand(input, constants);
      prepared.set(input, range);
    }
    return range;
  };
}
