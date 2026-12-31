import type { AutoMovieExternalModelResourceResolver } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { takePart } from "../fault/takePart";
import type { IGltfStructure } from "./IGltfStructure";
import type { IAccessorSource } from "./accessor/IAccessorSource";
import { admitAccessors } from "./accessor/admitAccessors";
import type { IParsedContainer } from "./container/IParsedContainer";
import { admitBufferViews } from "./container/admitBufferViews";
import { admitImages } from "./container/admitImages";
import { collectExternalResources } from "./container/collectExternalResources";
import { readGltfPayloads } from "./container/readGltfPayloads";
import { object } from "./properties/object";
import { optionalObject } from "./properties/optionalObject";
import { optionalStringArray } from "./properties/optionalStringArray";
import { readRecords } from "./properties/readRecords";
import { uniqueStrings } from "./properties/uniqueStrings";
import { admitMeshes } from "./scene/admitMeshes";
import { admitNodes } from "./scene/admitNodes";
import { admitScenes } from "./scene/admitScenes";
import { inspectExternalModelHierarchy } from "./scene/inspectExternalModelHierarchy";
import { admitSkins } from "./skin/admitSkins";

/**
 * Reads the lists, links, ranges and payloads of a glTF document.
 *
 * Whatever breaks the format is mended or left out, and a finding names it with its
 * JSON path and with how the file was read. Material and texture links are left to
 * the program that draws. A document of glTF 1.x is refused, because it keeps its
 * parts in dictionaries under other names.
 *
 * @param container The decoded container.
 * @param findings Receives what was mended or left out.
 * @param resolveResource Returns a sidecar's bytes for a URI, or `null`. It is
 *   called once for each external buffer and image entry.
 * @param pictures Whether the reader draws. Without them no image is asked for,
 *   checked or listed.
 */
export function readGltfStructure(
  container: IParsedContainer,
  findings: IAutoMovieGltfInspection.IFinding[],
  resolveResource?: AutoMovieExternalModelResourceResolver,
  pictures: boolean = true,
): IGltfStructure {
  const root: Record<string, unknown> = object(container.json, "glTF root");
  readVersion(root, findings);
  function records(name: string): Record<string, unknown>[] {
    return readRecords(root[name], name, findings);
  }

  const buffers: Record<string, unknown>[] = records("buffers");
  const images: Record<string, unknown>[] = pictures ? records("images") : [];
  const payloads: (Uint8Array | null)[] = readGltfPayloads({
    format: container.format,
    bin: container.bin,
    buffers,
    resolveResource,
    findings,
  });
  const bufferViews: (Record<string, unknown> | null)[] = admitBufferViews(
    records("bufferViews"),
    buffers,
    payloads,
    findings,
  );
  const imageBytes: (Uint8Array | null)[] = admitImages({
    images,
    bufferViews,
    resolveResource,
    findings,
  });
  const source: IAccessorSource = {
    accessors: admitAccessors(records("accessors"), bufferViews, findings),
    bufferViews,
    payloads,
  };

  const meshes: Record<string, unknown>[] = admitMeshes(
    records("meshes"),
    source.accessors,
    findings,
  );
  const declaredSkins: Record<string, unknown>[] = records("skins");
  const nodes: Record<string, unknown>[] = admitNodes(
    records("nodes"),
    { mesh: meshes.length, skin: declaredSkins.length },
    findings,
  );
  const parentByIndex: (number | undefined)[] = inspectExternalModelHierarchy(
    nodes,
    findings,
  );
  admitScenes(root.scene, records("scenes"), parentByIndex, findings);

  const declared: Record<string, unknown> = takePart(
    findings,
    (): Record<string, unknown> => optionalObject(root.extensions, "extensions"),
    {},
    "It was ignored.",
  );
  const extensions: Record<string, unknown> = Object.fromEntries(
    Object.entries(declared).filter(
      ([name, value]: [string, unknown]): boolean =>
        takePart(
          findings,
          (): boolean => {
            object(value, `extensions.${name}`);
            return true;
          },
          false,
          "The extension was ignored.",
        ),
    ),
  );
  return {
    format: container.format,
    document: { ...root, extensions },
    nodes,
    meshes,
    skins: admitSkins(declaredSkins, nodes.length, findings),
    animations: records("animations"),
    parentByIndex,
    extensions: uniqueStrings([
      ...optionalStringArray(root.extensionsUsed, "extensionsUsed", findings),
      ...Object.keys(declared),
    ]),
    resources: collectExternalResources(buffers, payloads, images, findings),
    source,
    imageBytes,
  };
}

/** Refuses glTF 1.x and reads any other version as 2.0. */
function readVersion(
  { asset }: Record<string, unknown>,
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  const version: unknown =
    typeof asset === "object" && asset !== null
      ? (asset as Record<string, unknown>).version
      : undefined;
  if (version === "2.0") return;
  if (typeof version === "string" && /^[01](?:\.|$)/u.test(version))
    throw new Error(
      `The file is glTF ${version}, whose parts have other names and forms than those of glTF 2.0.`,
    );
  findings.push({
    path: "asset.version",
    reason:
      (version === undefined
        ? "The file states no version"
        : `The file states the version ${JSON.stringify(version)}`) +
      " and was read as glTF 2.0.",
  });
}
