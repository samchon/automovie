import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { declareQuadrupedEarsPart } from "./declareQuadrupedEarsPart";
import { declareQuadrupedPart } from "./declareQuadrupedPart";

/**
 * Pure declarative equid assembly parameterized by species measurements (horse, pony, foal, donkey, mule).
 */
export function declareEquidPart(input: {
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly earLength?: PartMeasure;
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly headAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly neckAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  return declareQuadrupedPart({
    withersHeight: input.withersHeight ?? 1.72,
    girth: input.girth ?? 2.04,
    massKg: input.massKg ?? 640,
    proportions: {
      trunkLength: 0.62,
      hindquartersLength: 0.28,
      neckLength: 0.44,
      headLength: 0.34,
      tailLength: 0.5,
      limbRadius: 0.038,
    },
    material: "hide",
    footMaterial: "hoof",
    ears: declareQuadrupedEarsPart({
      length: input.earLength ?? 0.16,
      width: 0.065,
      plateThickness: 0.012,
      spacing: 0.14,
    }),
    saddleAttachment: input.saddleAttachment,
    headAttachment: input.headAttachment,
    neckAttachment: input.neckAttachment,
    drawing: input.drawing,
  });
}
