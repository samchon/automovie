import type { IAutoMovieMesh, IAutoMovieMeshTopology } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import type { IProvenSeam } from "./IProvenSeam";
import { meshLoftWithSeam } from "./meshLoftWithSeam";
import { partDrawingScale } from "./partDrawingScale";
import { partRingKey } from "./partRingKey";
import type { prepareLoftAxes } from "./prepareLoftAxes";
import { sharePartRings } from "./sharePartRings";

/**
 * Draw every part that proven seams join, once with what all its seams ask of it.
 *
 * Parts that seams connect stand or fall together, because they share their corners. Where
 * the drawn parts do not close, each of their seams is told and all keep their own drawing.
 *
 * @param axisOf The axes that the proofs of these seams have read.
 */
export function drawPartSeams(
  seams: readonly IProvenSeam[],
  issues: ModelIssues,
  axisOf: ReturnType<typeof prepareLoftAxes>,
): readonly IDrawnPart[] {
  const { phases, twisted } = sharePartRings(seams);
  for (const { path } of twisted)
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      "This seam closes a round of joined parts, on which the corners of the rings do not come back to themselves. Retaining its caps.",
    );
  const drawn: IDrawnPart[] = [];
  for (const group of connect(seams.filter((seam) => !twisted.has(seam)))) {
    const made: readonly IDrawnPart[] | string = drawGroup(group);
    if (typeof made === "string")
      for (const { path } of group.seams) issues.tell("model.drawing", "range", path, made);
    else drawn.push(...made);
  }
  return drawn;

  /** Draw the parts of a group, or say why they do not close. */
  function drawGroup({ seams: own, parts }: IGroup): readonly IDrawnPart[] | string {
    const made: Map<string, IDrawnPart> = new Map();
    try {
      for (const [key, ends] of parts)
        made.set(key, { boundary: ends[0]!.boundary, mesh: drawPart(ends) });
    } catch (error) {
      if (error instanceof RangeError) return `${error.message} Retaining original drawings.`;
      throw error;
    }
    // A cap that stays closes its part, so only parts without a cap between them form one body.
    const bodies: readonly IGroup[] = connect(
      own.filter(({ ends }) => ends[0].boundary.boundary.cap === "remove"),
    );
    const joined: ReadonlySet<string> = new Set(bodies.flatMap((body) => [...body.parts.keys()]));
    for (const keys of [
      ...bodies.map((body) => [...body.parts.keys()]),
      ...[...parts.keys()].filter((key) => !joined.has(key)).map((key) => [key]),
    ]) {
      const topology: IAutoMovieMeshTopology = inspectMeshTopology(
        mergeMeshes(
          keys.map((key) => {
            const { boundary, mesh }: IDrawnPart = made.get(key)!;
            return transformMesh(mesh, {
              translation: boundary.frameInLink.translation,
              rotation: boundary.frameInLink.rotation,
              scale: partDrawingScale(boundary),
            });
          }),
        ),
      );
      if (!topology.triangles || topology.degenerate || topology.nonManifoldEdges)
        return "The joined drawings failed manifold verification. Retaining original drawings.";
      if (!topology.watertight)
        return `The joined drawings leave ${topology.boundaryEdges} open edges. State a seam for every loop that runs through. Retaining original drawings.`;
      if (topology.volume <= 0)
        return "The joined drawings failed winding verification. Retaining original drawings.";
    }
    return [...made.values()];
  }

  function drawPart(ends: readonly IProvenSeam.IEnd[]): IAutoMovieMesh {
    const continuous: IProvenSeam.IEnd | undefined = ends.find(
      ({ boundary }) => boundary.boundary.uv === "continuous",
    );
    const split: IProvenSeam.IEnd | undefined = ends.find(
      ({ boundary }) => boundary.boundary.uv === "split",
    );
    if (continuous && split)
      issues.warn(
        "model.drawing",
        "conflict",
        [...split.boundary.sourcePath, "uv"],
        "One drawing has one course of texture coordinates, and another boundary of this part asks for a continuous one.",
        "split",
        "State one `uv` on every boundary of the part.",
      );
    return meshLoftWithSeam(ends[0]!.loft, {
      omitCapsAt: new Set(
        ends.flatMap(({ boundary, station }) => (boundary.boundary.cap === "remove" ? [station] : [])),
      ),
      loopPhases: new Map(
        ends.map(({ boundary }) => [boundary.boundary.loop, phases.get(partRingKey(boundary))!]),
      ),
      ends: ends.map(({ boundary: { boundary: { loop, end, strip } }, onto, bend }) => ({
        loop, end, strip, onto, bend,
      })),
      uvMode: continuous ? "continuous" : "split",
    }, axisOf);
  }
}

/** The new drawing of a part at its stated size, and one of the boundaries that stand on it. */
interface IDrawnPart {
  readonly boundary: IAutoMovieGeometryPartCompiled.IBoundary;
  readonly mesh: IAutoMovieMesh;
}

/** Parts that seams connect, each with its sides of them. */
interface IGroup {
  readonly seams: IProvenSeam[];
  readonly parts: Map<string, IProvenSeam.IEnd[]>;
}

function connect(seams: readonly IProvenSeam[]): readonly IGroup[] {
  const groupOf: Map<string, IGroup> = new Map();
  for (const seam of seams) {
    const keys: readonly string[] = seam.ends.map(({ boundary }) => JSON.stringify(boundary.occurrence));
    const [first, second]: readonly (IGroup | undefined)[] = keys.map((key) => groupOf.get(key));
    const group: IGroup = first ?? second ?? { seams: [], parts: new Map() };
    if (first && second && first !== second) {
      first.seams.push(...second.seams);
      for (const [key, ends] of second.parts) {
        first.parts.set(key, ends);
        groupOf.set(key, first);
      }
    }
    group.seams.push(seam);
    for (const [i, key] of keys.entries()) {
      groupOf.set(key, group);
      const ends: IProvenSeam.IEnd[] | undefined = group.parts.get(key);
      if (ends) ends.push(seam.ends[i]!);
      else group.parts.set(key, [seam.ends[i]!]);
    }
  }
  return [...new Set(groupOf.values())];
}
