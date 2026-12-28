import { AutoMovieGeometryModelValidationOperations } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import { decodeDataUri } from "../../gltf/container/decodeDataUri";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { readJointMappings } from "../../gltf/mapping/readJointMappings";
import { decodeGltfMaterials } from "../../gltf/material/decodeGltfMaterials";
import { readGltfStructure } from "../../gltf/readGltfStructure";
import { reportGltfRequirements } from "../../gltf/reportGltfRequirements";
import { readGltfNodes } from "../../gltf/scene/readGltfNodes";
import { turnVrm0Model } from "../../gltf/scene/turnVrm0Model";
import { readGltfSkins } from "../../gltf/skin/readGltfSkins";
import type { IExternalAsset } from "./IExternalAsset";

/**
 * Read of an imported glTF or GLB file what does not depend on the model that shows it.
 *
 * @param resolveCompanion Bytes of a file beside it, or null when there are none.
 * @returns The file, or why its bytes cannot be parsed as glTF 2.0.
 */
export function readExternalAsset(
  bytes: Uint8Array<ArrayBuffer>,
  resolveCompanion: (uri: string) => Uint8Array<ArrayBuffer> | null,
): IExternalAsset | string {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  let structure: IGltfStructure;
  try {
    structure = readGltfStructure(
      readGltfContainer(bytes, findings),
      findings,
      resolveCompanion,
    );
  } catch (cause) {
    return cause instanceof Error
      ? cause.message
      : "The external appearance bytes could not be decoded.";
  }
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
  const { nodes } = turnVrm0Model(
    structure.document,
    { nodes: declared, takes: [] },
    findings,
  );
  const images: IExternalAsset["images"] = decodeImages(
    structure,
    resolveCompanion,
    findings,
  );
  reportGltfRequirements(structure, findings);
  return {
    structure,
    nodes,
    skins,
    mappings,
    images,
    materials: decodeGltfMaterials(structure, findings),
    primitives: new Map(),
    findings,
  };
}

function decodeImages(
  structure: IGltfStructure,
  resolveCompanion: (uri: string) => Uint8Array<ArrayBuffer> | null,
  findings: IAutoMovieGltfInspection.IFinding[],
): IExternalAsset["images"] {
  const result: Map<
    string,
    { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
  > = new Map();
  const images: unknown = structure.document.images;
  if (!Array.isArray(images)) return result;
  for (let i: number = 0; i < images.length; ++i) {
    const entry: unknown = images[i];
    if (typeof entry !== "object" || entry === null) continue;
    const image: Record<string, unknown> = entry as Record<string, unknown>;
    let raw: Uint8Array | null = null;
    if (typeof image.bufferView === "number") {
      const view: Record<string, unknown> | null | undefined =
        structure.source.bufferViews[image.bufferView] as
          | Record<string, unknown>
          | null
          | undefined;
      if (view && typeof view.buffer === "number") {
        const payload: Uint8Array | null | undefined =
          structure.source.payloads[view.buffer];
        if (payload) {
          const offset: number =
            typeof view.byteOffset === "number" ? view.byteOffset : 0;
          const length: number =
            typeof view.byteLength === "number"
              ? view.byteLength
              : payload.byteLength - offset;
          raw = payload.subarray(offset, offset + length);
        }
      }
    } else if (typeof image.uri === "string") {
      const uri: string = image.uri;
      raw = uri.startsWith("data:")
        ? takePart(
            findings,
            (): Uint8Array => decodeDataUri(uri, `images[${i}].uri`, findings),
            null,
            "The image was left out.",
          )
        : resolveCompanion(uri);
    }
    if (!raw || raw.byteLength === 0) continue;
    const owned: Uint8Array<ArrayBuffer> = new Uint8Array(raw);
    const facts =
      AutoMovieGeometryModelValidationOperations.readImageFacts(owned);
    const mimeType: string =
      facts?.mediaType ??
      (typeof image.mimeType === "string"
        ? image.mimeType
        : "application/octet-stream");
    result.set(`__ext_img_${i}`, { mimeType, bytes: owned });
  }
  return result;
}
