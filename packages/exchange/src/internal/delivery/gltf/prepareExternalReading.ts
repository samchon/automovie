import type { IExternalAsset } from "./IExternalAsset";
import { readExternalAsset } from "./readExternalAsset";

/**
 * Keep one reading of a primary asset for this admission. A relative URI
 * can start resolving after another model supplies a missing companion.
 */
export function prepareExternalReading(
  bytes: Uint8Array<ArrayBuffer>,
  resources: ReadonlyMap<string, Bytes>,
): (base: string) => IExternalAsset | string {
  const used: Map<string, Bytes> = new Map();
  let asset: IExternalAsset | string | undefined;
  return (base): IExternalAsset | string => {
    function resolve(uri: string): Bytes {
      return (base ? resources.get(base + uri) : undefined) ??
        resources.get(uri) ??
        null;
    }
    if (asset !== undefined) {
      let current: boolean = true;
      for (const [uri, previous] of used) if (resolve(uri) !== previous) {
        current = false;
        break;
      }
      if (current) return asset;
    }
    used.clear();
    asset = readExternalAsset(bytes, (uri) => {
      const companion: Bytes = resolve(uri);
      used.set(uri, companion);
      return companion;
    });
    return asset;
  };
}

type Bytes = Uint8Array<ArrayBuffer> | null;
