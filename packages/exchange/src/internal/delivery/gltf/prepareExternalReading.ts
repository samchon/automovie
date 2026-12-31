import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import type { IExternalAsset } from "./IExternalAsset";
import { readExternalAsset } from "./readExternalAsset";

/**
 * Parse a primary glTF/GLB container once for this admission, expose its
 * referenced non-data URIs from the parsed JSON without a second parse, and
 * reuse both the parsed container and the decoded asset across models.
 */
export function prepareExternalReading(
  bytes: Uint8Array<ArrayBuffer>,
  resources: ReadonlyMap<string, Bytes>,
): {
  readonly uris: readonly string[];
  readonly read: (base: string) => IExternalAsset | string;
} {
  const containerFindings: IAutoMovieGltfInspection.IFinding[] = [];
  let parsed: IParsedContainer | null = null;
  let parseError: string | null = null;
  try {
    parsed = readGltfContainer(bytes, containerFindings);
  } catch (cause) {
    parseError =
      cause instanceof Error
        ? cause.message
        : "The external appearance bytes could not be decoded.";
  }

  const uris: string[] =
    parsed !== null ? collectReferencedUris(parsed.json) : [];
  const used: Map<string, Bytes> = new Map();
  let asset: IExternalAsset | string | undefined;

  return {
    uris,
    read: (base: string): IExternalAsset | string => {
      if (parseError !== null || parsed === null)
        return (
          parseError ?? "The external appearance bytes could not be decoded."
        );
      function resolve(uri: string): Bytes {
        return (
          (base ? resources.get(base + uri) : undefined) ??
          resources.get(uri) ??
          null
        );
      }
      if (asset !== undefined) {
        let current: boolean = true;
        for (const [uri, previous] of used) {
          if (resolve(uri) !== previous) {
            current = false;
            break;
          }
        }
        if (current) return asset;
      }
      used.clear();
      asset = readExternalAsset(
        bytes,
        (uri: string): Bytes => {
          const companion: Bytes = resolve(uri);
          used.set(uri, companion);
          return companion;
        },
        { container: parsed, findings: containerFindings },
      );
      return asset;
    },
  };
}

function collectReferencedUris(json: unknown): string[] {
  if (typeof json !== "object" || json === null) return [];
  const doc: Record<string, unknown> = json as Record<string, unknown>;
  const uris: string[] = [];
  for (const field of ["buffers", "images"] as const) {
    const entries: unknown = doc[field];
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (typeof entry !== "object" || entry === null) continue;
      const uri: unknown = (entry as Record<string, unknown>).uri;
      if (
        typeof uri === "string" &&
        uri.length > 0 &&
        !uri.startsWith("data:")
      )
        uris.push(uri);
    }
  }
  return uris;
}

type Bytes = Uint8Array<ArrayBuffer> | null;
