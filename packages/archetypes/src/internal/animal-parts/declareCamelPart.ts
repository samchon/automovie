import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { declareQuadrupedPart } from "./declareQuadrupedPart";

const CAMEL_COHORT_DEFAULTS: Readonly<
  Record<string, { readonly withers: number; readonly girth: number }>
> = {
  "mauritanian-adult-female": { withers: 1.85, girth: 2.02 },
  maur1: { withers: 1.82, girth: 1.98 },
  maur2: { withers: 1.86, girth: 2.04 },
  maur3: { withers: 1.88, girth: 2.06 },
  maur4: { withers: 1.84, girth: 2.0 },
  maur5: { withers: 1.9, girth: 2.08 },
};

/**
 * Pure declarative camel assembly over the shared quadruped body with one or more humps.
 */
export function declareCamelPart(input: {
  readonly cohort?: string;
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly humps?: readonly {
    readonly radiusShare: number;
    readonly behindShare: number;
    readonly riseShare?: number;
  }[];
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const row: { readonly withers: number; readonly girth: number } =
    CAMEL_COHORT_DEFAULTS[input.cohort ?? "mauritanian-adult-female"] ?? {
      withers: 1.85,
      girth: 2.02,
    };
  const humps = (
    input.humps ?? [{ radiusShare: 0.14, behindShare: 0.05, riseShare: 0.04 }]
  ).map((h, i) => ({
    key: i === 0 ? "hump" : `hump${i + 1}`,
    radiusShare: h.radiusShare,
    behindShare: h.behindShare,
    riseShare: h.riseShare,
  }));

  return declareQuadrupedPart({
    withersHeight: input.withersHeight ?? row.withers,
    girth: input.girth ?? row.girth,
    massKg: input.massKg ?? 450,
    proportions: {
      trunkLength: 0.64,
      neckLength: 0.56,
      headLength: 0.28,
      upperLimb: 0.24,
      lowerLimb: 0.26,
      cannon: 0.22,
      pastern: 0.08,
    },
    material: "fur",
    footMaterial: "hide",
    humps,
    saddleAttachment: input.saddleAttachment,
    drawing: input.drawing,
  });
}
