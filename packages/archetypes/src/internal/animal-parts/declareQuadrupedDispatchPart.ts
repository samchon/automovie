import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { declareCamelPart } from "./declareCamelPart";
import { declareCatPart } from "./declareCatPart";
import { declareDeerPart } from "./declareDeerPart";
import { declareDogPart } from "./declareDogPart";
import { declareEquidPart } from "./declareEquidPart";
import { declareOxPart } from "./declareOxPart";

/**
 * Pure declarative quadruped species dispatcher delegating to each species' pure part builder.
 */
export function declareQuadrupedDispatchPart(input: {
  readonly kind: "horse" | "pony" | "donkey" | "mule" | "dog" | "cat" | "ox" | "camel" | "deer";
  readonly withersHeight?: PartMeasure;
  readonly girth?: PartMeasure;
  readonly massKg?: number;
}): IAutoMoviePartAssembly {
  switch (input.kind) {
    case "horse":
      return declareEquidPart({
        withersHeight: input.withersHeight ?? 1.72,
        girth: input.girth ?? 2.04,
        massKg: input.massKg ?? 640,
      });
    case "pony":
      return declareEquidPart({
        withersHeight: input.withersHeight ?? 1.2954,
        girth: input.girth ?? 1.6256,
        massKg: input.massKg ?? 327.5,
      });
    case "donkey":
      return declareEquidPart({
        withersHeight: input.withersHeight ?? 1.1262,
        girth: input.girth ?? 1.212,
        massKg: input.massKg ?? 151.4,
        earLength: 0.28,
      });
    case "mule":
      return declareEquidPart({
        withersHeight: input.withersHeight ?? 1.45,
        girth: input.girth ?? 1.68,
        massKg: input.massKg ?? 390,
        earLength: 0.24,
      });
    case "dog":
      return declareDogPart({
        withersHeight: input.withersHeight,
        girth: input.girth,
        massKg: input.massKg,
      });
    case "cat":
      return declareCatPart({
        withersHeight: input.withersHeight,
        girth: input.girth,
        massKg: input.massKg,
      });
    case "ox":
      return declareOxPart({
        withersHeight: input.withersHeight,
        girth: input.girth,
        massKg: input.massKg,
      });
    case "camel":
      return declareCamelPart({
        withersHeight: input.withersHeight,
        girth: input.girth,
        massKg: input.massKg,
      });
    case "deer":
      return declareDeerPart({
        withersHeight: input.withersHeight,
        girth: input.girth,
        massKg: input.massKg,
      });
  }
}
