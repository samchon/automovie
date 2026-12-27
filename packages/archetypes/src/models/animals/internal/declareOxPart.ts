import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
import type { PartMeasure } from "./PartMeasure";
import { declareQuadrupedEarsPart } from "./declareQuadrupedEarsPart";
import { declareQuadrupedPart } from "./declareQuadrupedPart";

/**
 * Pure declarative working ox assembly over the shared quadruped body with optional horns, yoke and pack.
 */
export function declareOxPart(input: {
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly horns?: boolean;
  readonly hornLength?: PartMeasure;
  readonly hornRadius?: PartMeasure;
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly neckAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const withersHeight = input.withersHeight ?? 1.25;
  const hasHorns: boolean = input.horns ?? true;

  return declareQuadrupedPart({
    withersHeight,
    girth: input.girth ?? 1.65,
    massKg: input.massKg ?? 300,
    proportions: {
      trunkLength: 0.68,
      neckLength: 0.3,
      headLength: 0.34,
      tailLength: 0.52,
      limbRadius: 0.045,
    },
    material: "hide",
    footMaterial: "hoof",
    ears: declareQuadrupedEarsPart({ length: 0.16, width: 0.08, plateThickness: 0.012, spacing: 0.18 }),
    ...(hasHorns
      ? {
          cranialPair: {
            kind: "horns" as const,
            length: input.hornLength ?? scaled(0.28, withersHeight),
            radius: input.hornRadius ?? scaled(0.028, withersHeight),
          },
        }
      : {}),
    saddleAttachment: input.saddleAttachment,
    neckAttachment: input.neckAttachment,
    drawing: input.drawing,
  });
}
