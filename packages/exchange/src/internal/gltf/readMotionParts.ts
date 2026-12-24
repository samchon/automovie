import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import type { IMotionParts } from "./IMotionParts";
import { readGltfTakes } from "./animation/readGltfTakes";
import type { ITurnedModel } from "./scene/ITurnedModel";
import { readGltfNodes } from "./scene/readGltfNodes";
import { turnVrm0Model } from "./scene/turnVrm0Model";

/**
 * Reads the nodes and animations of a file. Meshes and skins are not read.
 *
 * @param reported Receives the findings. Without it the first one is refused with
 *   its place, because the result could not report it. A VRM 0.x model is turned to
 *   the facing of glTF only with it. Without it the clips play on the file's own
 *   nodes, which nobody turned.
 */
export function readMotionParts(
  structure: IGltfStructure,
  reported?: IAutoMovieGltfInspection.IFinding[],
): IMotionParts {
  const findings: IAutoMovieGltfInspection.IFinding[] = reported ?? [];
  const declared: IAutoMovieGltfInspection.INode[] = readGltfNodes(
    structure.nodes,
    structure.parentByIndex,
    findings,
  );
  const played: IMotionParts["takes"] = readGltfTakes(structure, findings);
  const [finding]: IAutoMovieGltfInspection.IFinding[] = findings;
  if (reported === undefined && finding !== undefined)
    throw new Error(`${finding.path}: ${finding.reason}`);
  const { nodes, takes }: ITurnedModel =
    reported === undefined
      ? { nodes: declared, takes: played }
      : turnVrm0Model(
          structure.document,
          { nodes: declared, takes: played },
          reported,
        );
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
