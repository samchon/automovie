import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import type { IModelForm } from "../model-form/IModelForm";
import { exposedFaces } from "../model-form/exposedFaces";
import { formsMesh } from "../model-form/formsMesh";
import { cross, length, subtract } from "../vectors/vector3";

/**
 * One-sided area of an element, square metres: that of an open surface, and half
 * the surface of a closed one.
 *
 * Follows Chen and Black, "Defining leaf area index for non-flat leaves", Plant,
 * Cell and Environment 15 (1992), who take half the total surface of any leaf form.
 */
export function oneSidedArea(
  forms: readonly IModelForm[],
  tell?: (reason: string) => void,
  members?: readonly IAutoMovieMesh[],
): number {
  let area: number = 0;
  if (forms.every((form: IModelForm): boolean => form.cell !== undefined)) {
    for (const { loop } of exposedFaces(forms, undefined, tell))
      for (let k: number = 2; k < loop.length; ++k)
        area += triangle(loop[0]!, loop[k - 1]!, loop[k]!) / 2;
    return area;
  }
  for (const [index, form] of forms.entries()) {
    if (form.oneSided !== undefined) {
      area += form.oneSided;
      continue;
    }
    const mesh: IAutoMovieMesh = members?.[index] ?? formsMesh([form]);
    const at = (i: number): IAutoMovieVector3 => {
      const k: number = 3 * mesh.indices![i]!;
      return {
        x: mesh.positions[k]!,
        y: mesh.positions[k + 1]!,
        z: mesh.positions[k + 2]!,
      };
    };
    let own: number = 0;
    for (let i: number = 0; i < mesh.indices!.length; i += 3)
      own += triangle(at(i), at(i + 1), at(i + 2));
    area += inspectMeshTopology(mesh).watertight ? own / 2 : own;
  }
  return area;

  function triangle(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
  ): number {
    return length(cross(subtract(b, a), subtract(c, a))) / 2;
  }
}
