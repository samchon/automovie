import type {
  IAutoMovieMesh,
  IAutoMovieMeshTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import type { IModelForm } from "../model-form/IModelForm";
import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { cross, dot, subtract } from "../vectors/vector3";

/**
 * Mesh a form with points that answer to those of another form of its kind, in its own frame.
 *
 * A round shape takes the number of sides from the other one. The hull of two sections
 * would choose its triangles by its form, so they are joined corner by corner instead.
 *
 * @param like The form that decides the points and the side that faces outward.
 */
export function formMesh(form: IModelForm, like: IModelForm): IAutoMovieMesh {
  if (form.sections && like.sections)
    return joined(form.sections, outward(like.sections));
  const { geometry, cell } = form;
  if (geometry.type === "primitive" && like.geometry.type === "primitive")
    return tessellateToMesh(geometry.shape, like.geometry.shape);
  if (geometry.type !== "mesh" || cell)
    throw new RangeError("A part changes between shapes with points of their own: a primitive, a solid loft, a revolution, a sheet or a mesh");
  return geometry.mesh;
}

type Sections = NonNullable<IModelForm["sections"]>;

function joined([a, b]: Sections, out: boolean): IAutoMovieMesh {
  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  const face = (p: IAutoMovieVector3, q: IAutoMovieVector3, r: IAutoMovieVector3): void =>
    pushFlatTriangle(target, [[p, 0, 0], ...(out
      ? [[q, 0, 0], [r, 0, 0]] as const
      : [[r, 0, 0], [q, 0, 0]] as const)]);
  const count: number = a.points.length;
  for (let i: number = 0; i < count; ++i) {
    const j: number = (i + 1) % count;
    face(a.points[i]!, a.points[j]!, b.points[j]!);
    face(a.points[i]!, b.points[j]!, b.points[i]!);
    face(a.centre, a.points[j]!, a.points[i]!);
    face(b.centre, b.points[i]!, b.points[j]!);
  }
  return { ...target, uvs: null, skin: null };
}

/** Whether a section that runs in the order of its corners has the other section behind it. */
function outward([a, b]: Sections): boolean {
  const run: IAutoMovieVector3 = subtract(b.centre, a.centre);
  let area: number = 0;
  for (const row of [a, b])
    for (const [i, point] of row.points.entries())
      area += dot(run, cross(
        subtract(point, row.centre),
        subtract(row.points[(i + 1) % row.points.length]!, row.centre),
      ));
  return area > 0;
}
