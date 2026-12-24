import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPatch,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { restoreConstructionState } from "../solid-construction/restoreConstructionState";
import { snapConstructionState } from "../solid-construction/snapConstructionState";
import { layPatch } from "../surface-patch/layPatch";
import type { IPatchBoundaryCurve } from "./IPatchBoundaryCurve";
import { readPatchBoundaryCurve } from "./readPatchBoundaryCurve";

const SCALE: number = AutoMovieGeometryConstructionViews.SCALE;

/**
 * Realize a patch: build its parts, read its curves on their faces, lay the
 * surface between them, then cut the faces along the curves. The faces and the
 * patch share the curves' vertices.
 */
export function realizeConstructionPatch(
  node: IAutoMovieConstructionPatch,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (
    node: string,
    contract: string,
    detail: string,
    findings?: readonly IAutoMovieGeometryError[],
  ) => void,
): void {
  for (const part of node.parts) walk(part);
  const snapshot: IAutoMovieConstructionState.ISnapshot = snapConstructionState(
    body,
    state,
  );
  const fail = (errors: readonly IAutoMovieGeometryError[]): void => {
    for (const error of errors)
      report(node.name, "patch", error.reason, [error]);
    restoreConstructionState(body, state, snapshot);
  };
  const curves: IPatchBoundaryCurve[] = [];
  for (const boundary of node.boundaries) {
    const face: number | undefined = state.faces.get(boundary.face);
    if (face === undefined)
      return report(
        node.name,
        "patch",
        `the face ${boundary.face} was not realized`,
      );
    if (
      boundary.type === "end" &&
      body.faces[face]!.cycles.some(
        (cycle) => cycle.kind === (boundary.end === "bottom" ? "start" : "end"),
      )
    )
      return report(
        node.name,
        "patch",
        `the ${boundary.end} end of ${boundary.face} is already cut away`,
      );
    const curve = readPatchBoundaryCurve(
      boundary,
      face,
      body,
      node.deviation * SCALE,
      SCALE,
    );
    if (!curve.success) return fail(curve.errors);
    curves.push(curve.value);
  }
  const laid = layPatch({
    boundaries: curves.map((curve) => curve.segments),
    deviation: node.deviation * SCALE,
    vertices: node.vertices,
  });
  if (laid.value === null) return fail(laid.success ? [] : laid.errors);
  if (!laid.success)
    for (const error of laid.errors)
      report(node.name, "patch", error.reason, [error]);
  const { positions, indices, errors } = laid.value;

  // A ring that is cut away leaves its vertices to the patch.
  const free: number[] = [];
  const vertex = (
    p: AutoMovieVector3Tuple,
    owner: number,
    a: number,
    b: number,
  ): number => {
    const id: number | undefined = free.pop();
    if (id === undefined)
      return AutoMovieGeometrySolidMeshWrite.vertex(body.mesh, p, owner, a, b);
    for (let d: number = 0; d < 3; ++d) {
      body.mesh.positions[3 * id + d] = p[d]!;
      body.mesh.coordinates[3 * id + d] = [owner, a, b][d]!;
    }
    return id;
  };

  // The curves' vertices belong to the faces they lie on.
  const vertices: number[] = [];
  for (const { face, kind, chart, segments, reversed } of curves) {
    const count: number = segments.length;
    const { surface, cycles, meshLoops } = body.faces[face]!;
    // An end that is cut away takes the face's own ring there with it.
    if (meshLoops !== undefined) {
      body.faces[face]!.meshLoops = meshLoops.filter(
        (loop) => loop.kind !== kind,
      );
      for (const loop of meshLoops)
        if (loop.kind === kind) free.push(...loop.vertices);
    }
    const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
      body.mesh,
      surface,
    );
    const ring: number[] = chart.map((c, k): number =>
      vertex(
        segments[reversed ? (count - k) % count : k]!.start,
        owner,
        c[0],
        c[1],
      ),
    );
    segments.forEach((_, i): void => {
      vertices.push(ring[reversed ? (count - i) % count : i]!);
    });
    cycles.push({
      kind,
      vertices: ring,
      chart,
      neighbours: chart.map(
        (from, k): IAutoMovieSolidCycle.INeighbour => ({
          face: -1,
          from,
          to: chart[(k + 1) % count]!,
        }),
      ),
    });
  }

  // The patch has no chart. Its owner answers for its vertices by their number.
  const at = (index: number): AutoMovieVector3Tuple => [
    positions[3 * index]!,
    positions[3 * index + 1]!,
    positions[3 * index + 2]!,
  ];
  const surface: IAutoMovieSolidSurface = {
    name: node.name,
    orientation: 1,
    point: (index) => ({ success: true, value: at(index) }),
    jet: (index) =>
      refuseGeometry(
        "surface",
        `${node.name} is a patch, which has vertices and no chart to derive`,
        { path: "patch", value: index },
      ),
  };
  const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
    body.mesh,
    surface,
  );
  for (let v: number = vertices.length; 3 * v < positions.length; ++v)
    vertices.push(vertex(at(v), owner, v, 0));
  for (const v of indices) body.mesh.indices.push(vertices[v]!);
  if (!laid.success) return;
  if (errors.deviation === null)
    report(
      node.name,
      "patch",
      `${node.vertices} vertices are too few to measure how near the patch comes to the smooth surface`,
    );
  else if (errors.deviation > node.deviation * SCALE)
    report(
      node.name,
      "patch",
      `${positions.length / 3} vertices keep the patch within ${errors.deviation / SCALE} m, not the ${node.deviation} m asked for`,
    );
}
