import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieTransform,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelForm } from "../model-form/IModelForm";
import { compose } from "../rigid-transforms/transform/compose";
import { formMesh } from "./formMesh";
import { invertFrame } from "./invertFrame";

/**
 * Give the drawing of a part a morph target for each of its other shapes.
 *
 * Point by point the target holds the way from the part's own shape to the other one, so
 * both need the same points in the same order. The solid and the mass stay as they are.
 *
 * @param shapes The forms of each other shape and the name of its target.
 * @param tell Hears why a shape gives no target.
 */
export function formedForms(
  forms: readonly IModelForm[],
  shapes: readonly { readonly name: string; readonly forms: readonly IModelForm[] }[],
  tell: (name: string, reason: string) => void,
): readonly IModelForm[] {
  const meshes: readonly IAutoMovieMesh[] = forms.map((form) => formMesh(form, form));
  const targets: IAutoMovieMeshMorphTarget[][] = forms.map(() => []);
  for (const { name, forms: others } of shapes) {
    const made: IAutoMovieMeshMorphTarget[] = [];
    for (const [i, form] of forms.entries()) {
      const other: IModelForm | undefined = others[i];
      const target: IAutoMovieMeshMorphTarget | null = other && others.length === forms.length
        ? way(name, meshes[i]!, form.frame, other, form)
        : null;
      if (target === null) {
        tell(name, "This shape has other points than the part's own, so it is left out.");
        break;
      }
      made.push(target);
    }
    if (made.length === forms.length)
      for (const [i, target] of made.entries()) targets[i]!.push(target);
  }
  return forms.map((form, i) => {
    const { digests: _digests, ...rest } = form;
    return {
      ...rest,
      geometry: { type: "mesh", mesh: { ...meshes[i]!, targets: targets[i]! } },
    };
  });
}

function way(
  name: string,
  mesh: IAutoMovieMesh,
  frame: IAutoMovieTransform,
  other: IModelForm,
  own: IModelForm,
): IAutoMovieMeshMorphTarget | null {
  if (other.geometry.type !== own.geometry.type) return null;
  // The points of a shape are read at rest, whatever they follow.
  const moved: IAutoMovieMesh = transformMesh(
    { ...formMesh(other, own), skin: null },
    compose(invertFrame(frame), other.frame),
  );
  const [a, b] = [mesh.indices, moved.indices];
  if (
    moved.positions.length !== mesh.positions.length ||
    a?.length !== b?.length ||
    (a && b && Array.prototype.some.call(a, (index: number, i: number): boolean => index !== b[i]))
  )
    return null;
  return {
    name,
    positions: difference(moved.positions, mesh.positions),
    normals: moved.normals && mesh.normals && difference(moved.normals, mesh.normals),
  };
}

function difference(to: ArrayLike<number>, from: ArrayLike<number>): number[] {
  return Array.from(to, (value: number, i: number): number => value - from[i]!);
}
