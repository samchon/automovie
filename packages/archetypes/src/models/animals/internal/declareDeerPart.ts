import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
import type { PartMeasure } from "./PartMeasure";
import { declareQuadrupedPart } from "./declareQuadrupedPart";

const DEER_COHORT_DEFAULTS: Readonly<
  Record<
    string,
    { readonly withers: number; readonly girth: number; readonly massKg: number; readonly antlers: boolean }
  >
> = {
  "boso-adult-male": { withers: 0.85, girth: 0.92, massKg: 54, antlers: true },
  "boso-adult-female": { withers: 0.76, girth: 0.84, massKg: 38, antlers: false },
};

/**
 * Pure declarative deer assembly over the shared quadruped body with optional branched antlers.
 */
export function declareDeerPart(input: {
  readonly cohort?: "boso-adult-male" | "boso-adult-female";
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
  readonly antlers?: boolean;
  readonly antlerLength?: PartMeasure;
  readonly antlerRadius?: PartMeasure;
  readonly tines?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const cohortKey: "boso-adult-male" | "boso-adult-female" =
    input.cohort ?? (input.antlers === false ? "boso-adult-female" : "boso-adult-male");
  const row = DEER_COHORT_DEFAULTS[cohortKey]!;
  const hasAntlers: boolean = input.antlers ?? row.antlers;
  const withersHeight = input.withersHeight ?? row.withers;

  return declareQuadrupedPart({
    withersHeight,
    girth: input.girth ?? row.girth,
    massKg: input.massKg ?? row.massKg,
    proportions: {
      trunkLength: 0.68,
      neckLength: 0.36,
      headLength: 0.28,
      tailLength: 0.14,
      limbRadius: 0.025,
    },
    material: "fur",
    footMaterial: "hoof",
    ...(hasAntlers
      ? {
          cranialPair: {
            kind: "antlers" as const,
            length: input.antlerLength ?? scaled(0.45, withersHeight),
            radius: input.antlerRadius ?? scaled(0.018, withersHeight),
            tines: input.tines ?? 3,
          },
        }
      : {}),
    drawing: input.drawing,
  });
}
