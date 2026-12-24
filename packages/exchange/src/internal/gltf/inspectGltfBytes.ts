import type {
  AutoMovieExternalModelResourceResolver,
  IAutoMovieClip,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import { readGltfTakes } from "./animation/readGltfTakes";
import { readGltfContainer } from "./container/readGltfContainer";
import { readJointMappings } from "./mapping/readJointMappings";
import { readGltfStructure } from "./readGltfStructure";
import type { ITurnedModel } from "./scene/ITurnedModel";
import { readGltfNodes } from "./scene/readGltfNodes";
import { turnVrm0Model } from "./scene/turnVrm0Model";
import { readGltfSkins } from "./skin/readGltfSkins";

/**
 * Reads every part a glTF or GLB file has, each by the rules of the format.
 *
 * A part that breaks them is mended or left out, with a finding. A VRM 0.x model is
 * turned to the facing of glTF.
 */
export function inspectGltfBytes(
  bytes: Uint8Array,
  resolveResource?: AutoMovieExternalModelResourceResolver,
): IAutoMovieGltfInspection {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const structure: IGltfStructure = readGltfStructure(
    readGltfContainer(bytes, findings),
    findings,
    resolveResource,
  );
  const declared: IAutoMovieGltfInspection.INode[] = readGltfNodes(
    structure.nodes,
    structure.parentByIndex,
    findings,
  );
  const skins: IAutoMovieGltfInspection.ISkin[] = readGltfSkins(
    structure,
    findings,
  );
  const mappings: IAutoMovieGltfInspection.IMapping[] = readJointMappings(
    structure,
    findings,
  );
  const played: IAutoMovieClip[] = readGltfTakes(structure, findings);
  const { nodes, takes }: ITurnedModel = turnVrm0Model(
    structure.document,
    { nodes: declared, takes: played },
    findings,
  );
  return {
    format: structure.format,
    counts: {
      nodes: nodes.length,
      meshes: structure.meshes.length,
      skins: skins.length,
      animations: takes.length,
    },
    extensions: structure.extensions,
    resources: structure.resources,
    nodes,
    skins,
    mappings,
    takes,
    findings,
  };
}
