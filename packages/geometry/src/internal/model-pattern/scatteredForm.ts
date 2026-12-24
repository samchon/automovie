import type {
  IAutoMovieMesh,
  IAutoMovieModelAnchor,
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
} from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { scatterCopies } from "../model-vegetation/scatterCopies";
import { oneSidedArea } from "./oneSidedArea";

/** Draw the scattered copies of one element as one mesh, whose frame is the place that bears them. */
export function scatteredForm(
  id: string, rule: IAutoMovieModelShapePattern.IScatter, forms: readonly IModelForm[],
  part: (name: string) => IModelPlacement, anchor: (
    a: IAutoMovieModelAnchor,
  ) => IAutoMovieTransform,
): IModelForm {
  const element: IAutoMovieMesh = formsMesh(forms);
  // Only a cover divides the area it bears among its copies.
  const area: number = rule.place.type === "cover" ? oneSidedArea(forms) : 0;
  const { frame, count, read } = scatterCopies(id, rule, area, part, anchor);
  const vertices: number = element.positions.length / 3;
  const failure = formCapacityFailure(
    count * vertices,
    count * element.indices!.length,
    { vertices: 0xffffffff, indices: 0xffffffff },
  );
  if (failure) throw new FormFailure("model.pattern", failure.errors);
  const own: readonly number[] = element.colors === undefined
    ? new Array<number>(element.positions.length).fill(1)
    : Array.from(element.colors);
  const copies: IAutoMovieMesh[] = [];
  for (let i: number = 0; i < count; ++i) {
    const { origin, rotation, size, tone } = read(i);
    const copy: IAutoMovieMesh = transformMesh(element, {
      translation: origin,
      rotation,
      scale: { x: size, y: size, z: size },
    });
    copies.push(
      rule.vary?.tone
        ? { ...copy, colors: own.map((c: number): number => c * tone) }
        : copy,
    );
  }
  return { ...drawnForm(mergeMeshes(copies)), frame };
}
