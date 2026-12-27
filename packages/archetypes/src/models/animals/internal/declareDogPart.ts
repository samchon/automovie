import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { declareQuadrupedEarsPart } from "./declareQuadrupedEarsPart";
import { declareQuadrupedPart } from "./declareQuadrupedPart";

const DOG_COHORT_DEFAULTS: Readonly<
  Record<string, { readonly withers: number; readonly girth: number }>
> = {
  pet: { withers: 0.54, girth: 0.68 },
  show: { withers: 0.56, girth: 0.71 },
  sled: { withers: 0.58, girth: 0.73 },
};

/**
 * Pure declarative dog assembly over the shared quadruped body with cohort defaults and optional collar/lead.
 */
export function declareDogPart(input: {
  readonly cohort?: "pet" | "show" | "sled";
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly neckAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const row: { readonly withers: number; readonly girth: number } =
    DOG_COHORT_DEFAULTS[input.cohort ?? "sled"] ?? { withers: 0.58, girth: 0.73 };

  return declareQuadrupedPart({
    withersHeight: input.withersHeight ?? row.withers,
    girth: input.girth ?? row.girth,
    massKg: input.massKg ?? 22,
    proportions: {
      trunkLength: 0.72,
      neckLength: 0.3,
      headLength: 0.34,
      tailLength: 0.55,
      limbRadius: 0.045,
    },
    material: "fur",
    footMaterial: "pad",
    ears: declareQuadrupedEarsPart({ length: 0.09, width: 0.06, plateThickness: 0.008, spacing: 0.1, material: "fur" }),
    neckAttachment: input.neckAttachment,
    saddleAttachment: input.saddleAttachment,
    drawing: input.drawing,
  });
}
