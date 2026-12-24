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
import { readGltfNodes } from "./scene/readGltfNodes";
import { readGltfSkins } from "./skin/readGltfSkins";

/** Reads every part a glTF or GLB file has, each by the rules of the format. */
export function inspectGltfBytes(
  bytes: Uint8Array,
  resolveResource?: AutoMovieExternalModelResourceResolver,
): IAutoMovieGltfInspection {
  const structure: IGltfStructure = readGltfStructure(
    readGltfContainer(bytes),
    resolveResource,
  );
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const nodes: IAutoMovieGltfInspection.INode[] = readGltfNodes(
    structure.nodes,
    structure.parentByIndex,
    findings,
  );
  const skins: IAutoMovieGltfInspection.ISkin[] = readGltfSkins(
    structure,
    findings,
  );
  const mappings: IAutoMovieGltfInspection.IMapping[] =
    readJointMappings(structure, findings);
  const takes: IAutoMovieClip[] = readGltfTakes(structure, findings);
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
