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
export function formMesh(
  form: IModelForm,
  like: IModelForm,
  collapsed?: readonly [boolean, boolean],
  sides?: readonly boolean[],
): IAutoMovieMesh {
  if (form.sections && like.sections) {
    const skip: readonly [boolean, boolean] = collapsed ?? [
      isCollapsed(form.sections[0]) && isCollapsed(like.sections[0]),
      isCollapsed(form.sections[1]) && isCollapsed(like.sections[1]),
    ];
    return joined(form.sections, outward(like.sections), skip, sides);
  }
  const { geometry, cell } = form;
  if (geometry.type === "primitive" && like.geometry.type === "primitive")
    return tessellateToMesh(geometry.shape, like.geometry.shape);
  if (geometry.type !== "mesh" || cell)
    throw new RangeError("A part changes between shapes with points of their own: a primitive, a solid loft, a revolution, a sheet or a mesh");
  return geometry.mesh;
}

type Sections = NonNullable<IModelForm["sections"]>;

function joined(
  [a, b]: Sections,
  out: boolean,
  [skipA, skipB]: readonly [boolean, boolean],
  sides: readonly boolean[] | undefined,
): IAutoMovieMesh {
  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  const face = (
    p: IAutoMovieVector3,
    q: IAutoMovieVector3,
    r: IAutoMovieVector3,
  ): void =>
    pushFlatTriangle(target, [[p, 0, 0], ...(out
      ? [[q, 0, 0], [r, 0, 0]] as const
      : [[r, 0, 0], [q, 0, 0]] as const)]);
  const omitA: boolean = skipA && !skipB;
  const omitB: boolean = skipB && !skipA;
  const count: number = a.points.length;
  for (let i: number = 0; i < count; ++i) {
    const j: number = (i + 1) % count;
    if (sides && !sides[i]) continue;
    if (!omitA) face(a.points[i]!, a.points[j]!, b.points[j]!);
    if (!omitB) face(a.points[i]!, b.points[j]!, b.points[i]!);
    if (sides) continue;
    if (!omitA) face(a.centre, a.points[j]!, a.points[i]!);
    if (!omitB) face(b.centre, b.points[i]!, b.points[j]!);
  }
  if (sides) {
    // A triangle of the shared cap plan needs no additional centre vertex.
    face(a.points[0]!, a.points[2]!, a.points[1]!);
    face(b.points[0]!, b.points[1]!, b.points[2]!);
  }
  return { ...target, uvs: null, skin: null };
}

function isCollapsed(section: Sections[number]): boolean {
  const { centre, points } = section;
  if (points.length === 0) return false;
  for (let i: number = 0; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    if (p.x !== centre.x || p.y !== centre.y || p.z !== centre.z) return false;
  }
  return true;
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
