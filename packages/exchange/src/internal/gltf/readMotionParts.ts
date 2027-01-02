import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import { readGltfTakes } from "./animation/readGltfTakes";
import type { ITurnedModel } from "./scene/ITurnedModel";
import { readGltfNodes } from "./scene/readGltfNodes";
import { turnVrm0Model } from "./scene/turnVrm0Model";

/**
 * Reads the nodes and animations of a file, with a VRM 0.x model turned to the facing
 * of glTF. Meshes and skins are not read.
 *
 * @param findings Receives what was mended or left out.
 */
export function readMotionParts(
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
  includeNodes?: ReadonlySet<number>,
  readPointer?: Parameters<typeof readGltfTakes>[3],
): ITurnedModel {
  // Camera readers need the original matrix when its decomposition is inexact.
  return turnVrm0Model(
    structure.document,
    {
      nodes: readGltfNodes(structure.nodes, structure.parentByIndex, findings),
      takes: readGltfTakes(structure, findings, includeNodes, readPointer),
    },
    findings,
  );
}
