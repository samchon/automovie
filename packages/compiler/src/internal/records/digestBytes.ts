import { AutoMovieGeometryPicture } from "@automovie/geometry";

interface INodeHash {
  update(data: Uint8Array): INodeHash;
  digest(encoding: "hex"): string;
}

interface INodeCrypto {
  createHash(algorithm: string): INodeHash;
}

interface INodeProcess {
  getBuiltinModule?: (specifier: string) => unknown;
}

const NODE_CRYPTO: INodeCrypto | null = resolveNodeCrypto();

/**
 * Compute the canonical `sha256:<hex>` digest of raw bytes.
 *
 * Uses Node's native OpenSSL SHA-256 via `process.getBuiltinModule("node:crypto")`
 * when available without introducing any static Node import into browser bundles,
 * and falls back to `@automovie/geometry`'s pure JS SHA-256 elsewhere.
 */
export function digestBytes(bytes: Uint8Array): string {
  if (NODE_CRYPTO !== null) {
    return `sha256:${NODE_CRYPTO.createHash("sha256").update(bytes).digest("hex")}`;
  }
  return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}

function resolveNodeCrypto(): INodeCrypto | null {
  const proc: INodeProcess | undefined = (
    globalThis as { readonly process?: INodeProcess }
  ).process;
  if (typeof proc?.getBuiltinModule !== "function") return null;
  try {
    const mod: unknown = proc.getBuiltinModule("node:crypto");
    if (
      mod !== null &&
      typeof mod === "object" &&
      typeof (mod as Partial<INodeCrypto>).createHash === "function"
    ) {
      return mod as INodeCrypto;
    }
  } catch {
    return null;
  }
  return null;
}
