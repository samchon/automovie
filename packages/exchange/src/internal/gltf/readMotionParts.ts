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
 * @param findings Receives what was mended or left out.
 * @param facing `turned` brings a VRM 0.x model to the facing of glTF. `as stored`
 *   leaves it, for clips that play on the file's own nodes, which nobody turned.
 */
export function readMotionParts(
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
  facing: "turned" | "as stored",
): IMotionParts {
  const stored: ITurnedModel = {
    nodes: readGltfNodes(
      structure.nodes,
      structure.parentByIndex,
      findings,
    ),
    takes: readGltfTakes(structure, findings),
  };
  const { nodes, takes }: ITurnedModel =
    facing === "turned"
      ? turnVrm0Model(structure.document, stored, findings)
      : stored;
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
