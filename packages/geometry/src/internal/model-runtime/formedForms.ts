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
  sides?: readonly (readonly boolean[])[],
): readonly IModelForm[] {
  const collapsedEnds: readonly (readonly [boolean, boolean] | undefined)[] = forms.map(
    (form: IModelForm, i: number): readonly [boolean, boolean] | undefined => {
      if (!form.sections) return undefined;
      let skipA: boolean = isCollapsedSection(form.sections[0]);
      let skipB: boolean = isCollapsedSection(form.sections[1]);
      if (!skipA && !skipB) return [false, false];
      const expectedCount: number = form.sections[0].points.length;
      for (const { forms: others } of shapes) {
        if (others.length !== forms.length) continue;
        const other: IModelForm | undefined = others[i];
        if (
          !other?.sections ||
          other.sections[0].points.length !== expectedCount
        )
          continue;
        if (skipA && !isCollapsedSection(other.sections[0])) skipA = false;
        if (skipB && !isCollapsedSection(other.sections[1])) skipB = false;
        if (!skipA && !skipB) break;
      }
      return [skipA, skipB];
    },
  );
  const meshes: readonly IAutoMovieMesh[] = forms.map((form, i) =>
    formMesh(form, form, collapsedEnds[i], sides?.[i]),
  );
  const targets: IAutoMovieMeshMorphTarget[][] = forms.map(() => []);
  const prepared = new Map<readonly IModelForm[], readonly IAutoMovieMeshMorphTarget[]>();
  for (const { name, forms: others } of shapes) {
    const known = prepared.get(others);
    if (known) {
      for (const [i, target] of known.entries()) targets[i]!.push({ ...target, name });
      continue;
    }
    const made: IAutoMovieMeshMorphTarget[] = [];
    for (const [i, form] of forms.entries()) {
      const other: IModelForm | undefined = others[i];
      const target: IAutoMovieMeshMorphTarget | null = other && others.length === forms.length
        ? way(name, meshes[i]!, form.frame, other, form, collapsedEnds[i], sides?.[i])
        : null;
      if (target === null) {
        tell(
          name,
          "This shape has other points than the part's own, so it is left out.",
        );
        break;
      }
      made.push(target);
    }
    if (made.length === forms.length) {
      prepared.set(others, made);
      for (const [i, target] of made.entries()) targets[i]!.push(target);
    }
  }
  return forms.map((form, i) => ({
    ...form,
    geometry: { type: "mesh", mesh: { ...meshes[i]!, targets: targets[i]! } },
  }));
}

function way(
  name: string,
  mesh: IAutoMovieMesh,
  frame: IAutoMovieTransform,
  other: IModelForm,
  own: IModelForm,
  collapsed: readonly [boolean, boolean] | undefined,
  sides: readonly boolean[] | undefined,
): IAutoMovieMeshMorphTarget | null {
  if (other.geometry.type !== own.geometry.type) return null;
  // The points of a shape are read at rest, whatever they follow.
  const moved: IAutoMovieMesh = transformMesh(
    { ...formMesh(other, own, collapsed, sides), skin: null },
    compose(invertFrame(frame), other.frame),
  );
  const [a, b] = [mesh.indices, moved.indices];
  if (
    moved.positions.length !== mesh.positions.length ||
    a?.length !== b?.length ||
    (a &&
      b &&
      Array.prototype.some.call(a, (
      index: number,
      i: number,
    ): boolean => index !== b[i]))
  )
    return null;
  return {
    name,
    positions: difference(moved.positions, mesh.positions),
    normals:
      moved.normals &&
      mesh.normals &&
      normalDifference(moved.normals, mesh.normals),
  };
}

function difference(to: ArrayLike<number>, from: ArrayLike<number>): number[] {
  return Array.from(to, (value: number, i: number): number => value - from[i]!);
}

/** Keep rest normals constant on faces whose target geometry collapses to zero area. */
function normalDifference(to: ArrayLike<number>, from: ArrayLike<number>): number[] {
  const out: number[] = new Array(to.length);
  for (let i: number = 0; i + 2 < to.length; i += 3) {
    const tx: number = to[i]!;
    const ty: number = to[i + 1]!;
    const tz: number = to[i + 2]!;
    if (tx === 0 && ty === 0 && tz === 0) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
    } else {
      out[i] = tx - from[i]!;
      out[i + 1] = ty - from[i + 1]!;
      out[i + 2] = tz - from[i + 2]!;
    }
  }
  return out;
}

function isCollapsedSection(
  section: NonNullable<IModelForm["sections"]>[number],
): boolean {
  const { centre, points } = section;
  if (points.length === 0) return false;
  for (let i: number = 0; i < points.length; ++i) {
    const p = points[i]!;
    if (p.x !== centre.x || p.y !== centre.y || p.z !== centre.z) return false;
  }
  return true;
}
