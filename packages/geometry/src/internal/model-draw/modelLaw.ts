import type { IAutoMovieModelLaw } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IModelMeasure } from "./IModelMeasure";

// Jenkins et al. (2003), Forest Science 49(1), Tables 4 and 6 and
// pp. 18-20 on hardwood pseudodata. Diameter enters in centimetres.
// https://research.fs.usda.gov/download/treesearch/6996.pdf
export function modelLaw(
  law: IAutoMovieModelLaw,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  if (law.source === "FishBase.OncorhynchusMykiss.totalLengthWeight") {
    // FishBase Ref. 93245, Bayesian length-weight estimate in grams from
    // total length in centimetres. https://www.fishbase.org/summary/239
    // The selected population spans 10–15 inches in the Missouri guide.
    // https://mdc.mo.gov/discover-nature/field-guide/rainbow-trout
    if (law.inputs.length !== 1 || law.inputs[0]!.variable !== "totalLength")
      throw new RangeError("Rainbow trout mass requires totalLength");
    const length: IModelMeasure = read(law.inputs[0]!.dimension);
    if (length.unit !== "m" || !(length.value >= 0.254 && length.value <= 0.381))
      throw new RangeError("Total length outside the selected rainbow trout population");
    return { value: 0.00933 * powBinary64(100 * length.value, 3.03) / 1000, unit: "kg" };
  }
  const match: RegExpExecArray | null = /^Jenkins2003\.(whiteOak|douglasFir)\.(aboveground|stem)$/.exec(law.source);
  if (!match) throw new RangeError(`Unregistered measurement source ${law.source}`);
  if (law.inputs.length !== 1 || law.inputs[0]!.variable !== "dbh")
    throw new RangeError(`${law.source} needs exactly one dbh input`);
  const diameter: IModelMeasure = read(law.inputs[0]!.dimension);
  const oak: boolean = match[1] === "whiteOak";
  const cm: number = diameter.value * 100;
  if (diameter.unit !== "m" || !(cm >= 2.5 && cm <= (oak ? 230 : 210)))
    throw new RangeError(`Diameter outside the supported range for ${law.source}`);
  const mass: number = Math.exp(oak ? -2.0127 + 2.4342 * Math.log(cm) : -2.2304 + 2.4435 * Math.log(cm));
  if (match[2] === "aboveground") return { value: mass, unit: "kg" };
  const wood: number = Math.exp(oak ? -0.3065 - 5.424 / cm : -0.3737 - 1.8055 / cm);
  const bark: number = Math.exp(oak ? -2.0129 - 1.6805 / cm : -2.098 - 1.1432 / cm);
  return { value: mass * (wood + bark), unit: "kg" };
}
