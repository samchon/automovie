import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import type { IMotionParts } from "./IMotionParts";
import { readGltfTakes } from "./animation/readGltfTakes";
import { readGltfNodes } from "./scene/readGltfNodes";

/**
 * Reads the nodes and animations of a file for a result without findings.
 *
 * Meshes and skins are not read. The first finding is refused with its place,
 * because the result could not report it.
 */
export function readMotionParts(structure: IGltfStructure): IMotionParts {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const nodes: IAutoMovieGltfInspection.INode[] = readGltfNodes(
    structure.nodes,
    structure.parentByIndex,
    findings,
  );
  const takes: IMotionParts["takes"] = readGltfTakes(structure, findings);
  const [finding]: IAutoMovieGltfInspection.IFinding[] = findings;
  if (finding !== undefined)
    throw new Error(`${finding.path}: ${finding.reason}`);
  return {
    nodes: nodes.map(
      ({
        id,
        index,
        name,
        parent,
        transform,
      }: IAutoMovieGltfInspection.INode): IAutoMovieExternalMotionNodeInspection => ({
        id,
        index,
        name,
        parent,
        transform,
      }),
    ),
    takes,
  };
}
