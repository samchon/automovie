import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { surfaceMoments } from "../physical-mass-properties/surfaceMoments";
import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { distance } from "../vectors/vector3/distance";

/**
 * What the forms of one part are made of where its mass lies evenly on their surface, each
 * in its own frame. The faces in which two solids of the part meet lie inside it and carry
 * none of the mass.
 *
 * The volume stays the enclosed one and is shared by the area, by which the mass of a part
 * is split between its forms. A surface that encloses none has its area in its place, so
 * such a part states its mass.
 *
 * @reference newton/_src/geometry/inertia.py:169-205 of Newton at f895949fd4a4 takes a thin
 *   spherical shell's moment about any diameter as 2/3 of its mass times its radius squared.
 */
export function thinShells(forms: readonly IModelForm[], part: string): Matter[] {
  const [first] = forms;
  if (forms.length === 1 && first!.solid?.kind === "sphere") {
    const moment: number = 2 * first!.solid.radius * first!.solid.radius / 3;
    return [{ ...first!, unit: { x: moment, y: moment, z: moment } }];
  }
  const faces: IFace[] = forms.flatMap(facesOf);
  const outer: ReadonlySet<IFace> = new Set(
    forms.length === 1 ? faces : faces.filter((face) => !faces.some((other) => meets(face, other))),
  );
  const shells = forms.map((_, i) =>
    surfaceMoments(faces.filter((face) => face.form === i && outer.has(face)).map(({ loop }) => loop)));
  const area: number = shells.reduce((sum, shell) => sum + shell.area, 0);
  if (!(area > 0)) throw new RangeError(`The hollow part ${part} has no surface`);
  const enclosed: number = forms.reduce((sum, { volume }) => sum + volume, 0);
  return shells.map(({ area: own, ...shell }) => ({ ...shell, volume: (enclosed || area) * (own / area) }));
}

type Matter = Pick<IModelForm, "volume" | "centroid" | "unit" | "inertiaRotation">;

interface IFace {
  /** The form it bounds, by its place among the others. */
  readonly form: number;

  /** Its corners in the form's own frame. */
  readonly loop: readonly IAutoMovieVector3[];

  /** Its corners in the part's frame. */
  readonly placed: readonly IAutoMovieVector3[];
}

function facesOf(form: IModelForm, i: number): IFace[] {
  const place = preparePoint({ position: form.frame.translation, rotation: form.frame.rotation });
  return loopsOf(form).map((loop): IFace => ({ form: i, loop, placed: loop.map(place) }));
}

function loopsOf({ solid, geometry }: IModelForm): readonly (readonly IAutoMovieVector3[])[] {
  if (solid?.kind === "hull" && solid.hull) return solid.hull.faces.map(({ loop }) => loop);
  if (geometry.type !== "mesh" && geometry.type !== "primitive") return [];
  const { positions, indices }: IAutoMovieMesh = geometry.type === "mesh"
    ? geometry.mesh
    : tessellateToMesh(geometry.shape);
  const point = (corner: number): IAutoMovieVector3 => {
    const at: number = 3 * (indices?.[corner] ?? corner);
    return { x: positions[at]!, y: positions[at + 1]!, z: positions[at + 2]! };
  };
  return Array.from({ length: (indices?.length ?? positions.length / 3) / 3 }, (_, i) =>
    [point(3 * i), point(3 * i + 1), point(3 * i + 2)]);
}

/** Whether two forms share a whole face. */
function meets(a: IFace, b: IFace): boolean {
  if (a.form === b.form || a.placed.length !== b.placed.length) return false;
  const reach: number = a.placed.reduce((most, { x, y, z }) =>
    Math.max(most, Math.abs(x), Math.abs(y), Math.abs(z)), 0);
  return a.placed.every((p) => b.placed.some((q) => distance(p, q) <= weldDistance(reach)));
}
