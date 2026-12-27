import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareLoadBoxPart } from "../../../internal/part-templates/declareLoadBoxPart";
import { declareLoadMountPart } from "../../../internal/part-templates/declareLoadMountPart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative pack-load assembly composing `LoadMount` with independently selectable
 * left and right pack boxes.
 */
export function declarePackLoadPart(input: {
  readonly length?: PartMeasure;
  readonly height?: PartMeasure;
  readonly thickness?: PartMeasure;
  readonly halfSpan?: PartMeasure;
  readonly padLength?: PartMeasure;
  readonly leftKg?: PartMeasure | null;
  readonly rightKg?: PartMeasure | null;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.45;
  const height = input.height ?? 0.35;
  const thickness = input.thickness ?? 0.2;
  const leftKg = input.leftKg === undefined ? 12 : input.leftKg;
  const rightKg = input.rightKg === undefined ? 12 : input.rightKg;

  return declareLoadMountPart({
    halfSpan: input.halfSpan ?? 0.28,
    padLength: input.padLength ?? length,
    ...(leftKg !== null
      ? {
          leftLoad: declareLoadBoxPart({
            length,
            height,
            thickness,
            kg: leftKg,
            material: input.material,
            drawing: input.drawing,
          }),
        }
      : {}),
    ...(rightKg !== null
      ? {
          rightLoad: declareLoadBoxPart({
            length,
            height,
            thickness,
            kg: rightKg,
            material: input.material,
            drawing: input.drawing,
          }),
        }
      : {}),
  });
}
