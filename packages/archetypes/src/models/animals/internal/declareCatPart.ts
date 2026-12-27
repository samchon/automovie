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
 * Pure declarative domestic cat assembly over the shared quadruped body with pinna ears.
 */
export function declareCatPart(input: {
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  return declareQuadrupedPart({
    withersHeight: input.withersHeight ?? 0.25,
    girth: input.girth ?? 0.34,
    massKg: input.massKg ?? 4.5,
    proportions: {
      trunkLength: 0.95,
      hindquartersLength: 0.32,
      neckLength: 0.26,
      headLength: 0.32,
      tailLength: 1.05,
      limbRadius: 0.055,
    },
    material: "fur",
    footMaterial: "pad",
    ears: declareQuadrupedEarsPart({ length: 0.05, width: 0.04, plateThickness: 0.005, spacing: 0.06, material: "fur" }),
    saddleAttachment: input.saddleAttachment,
    drawing: input.drawing,
  });
}
