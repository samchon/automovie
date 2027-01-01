import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLoadMount } from "../../../templates/animals/AutoMovieArchetypeLoadMount";
import type { PartMeasure } from "../equid/animal-parts/PartMeasure";

/**
 * Pure declarative pack-load assembly composing `AutoMovieArchetypeLoadMount.part` with independently
 * selectable left and right pack boxes.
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

  return AutoMovieArchetypeLoadMount.part({
    halfSpan: input.halfSpan ?? 0.28,
    padLength: input.padLength ?? length,
    ...(leftKg !== null
      ? {
          leftLoad: AutoMovieArchetypeLoadMount.loadBox({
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
          rightLoad: AutoMovieArchetypeLoadMount.loadBox({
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
