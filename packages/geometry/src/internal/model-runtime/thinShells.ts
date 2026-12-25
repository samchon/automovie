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
 * @reference [Newton](https://github.com/newton-physics/newton): a thin spherical shell's moment about any diameter is 2/3 of its
 *   mass times its radius squared
 */
export function thinShells(forms: readonly IModelForm[], part: string): Matter[] {
  const [first] = forms;
  if (forms.length === 1 && first!.solid?.kind === "sphere") {
    const moment: number = 2 * first!.solid.radius * first!.solid.radius / 3;
    return [{ ...first!, unit: { x: moment, y: moment, z: moment } }];
  }
  const faces: IFace[] = forms.flatMap(facesOf);
  const byForm: (readonly IAutoMovieVector3[])[][] = forms.map(() => []);
  if (forms.length === 1) {
    for (const face of faces) byForm[face.form]!.push(face.loop);
  } else {
    const byCount: Map<number, IFace[]> = new Map();
    for (const face of faces) {
      const count: number = face.placed.length;
      let bucket: IFace[] | undefined = byCount.get(count);
      if (!bucket) byCount.set(count, (bucket = []));
      bucket.push(face);
    }
    for (const face of faces) {
      const candidates: readonly IFace[] = byCount.get(face.placed.length)!;
      let shared: boolean = false;
      for (const other of candidates) {
        if (meets(face, other)) {
          shared = true;
          break;
        }
      }
      if (!shared) byForm[face.form]!.push(face.loop);
    }
  }
  const shells = byForm.map((loops) => surfaceMoments(loops));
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

  readonly tol: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function facesOf(form: IModelForm, i: number): IFace[] {
  const place = preparePoint({ position: form.frame.translation, rotation: form.frame.rotation });
  return loopsOf(form).map((loop): IFace => {
    const placed: IAutoMovieVector3[] = loop.map(place);
    let reach: number = 0;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const { x, y, z } of placed) {
      const ax: number = Math.abs(x);
      const ay: number = Math.abs(y);
      const az: number = Math.abs(z);
      if (ax > reach) reach = ax;
      if (ay > reach) reach = ay;
      if (az > reach) reach = az;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    return {
      form: i,
      loop,
      placed,
      tol: weldDistance(reach),
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
    };
  });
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
  const tol: number = a.tol;
  const pad: number = 2 * tol;
  if (
    a.minX < b.minX - pad ||
    a.maxX > b.maxX + pad ||
    a.minY < b.minY - pad ||
    a.maxY > b.maxY + pad ||
    a.minZ < b.minZ - pad ||
    a.maxZ > b.maxZ + pad
  )
    return false;
  return a.placed.every((p) => b.placed.some((q) => distance(p, q) <= tol));
}
