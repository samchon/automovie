import { digestSha256InScript } from "./digestSha256InScript";

/**
 * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase hexadecimal.
 *
 * Node works it out by the instructions of the processor. A browser has only an
 * asynchronous one, so there it is worked out here.
 */
export function digestSha256Bytes(bytes: Uint8Array): string {
  const host: { readonly process?: IHostProcess } = globalThis as { process?: IHostProcess };
  const crypto: IHostCrypto | undefined = host.process?.getBuiltinModule?.(
    "node:crypto",
  );
  return crypto
    ? `sha256:${crypto.hash("sha256", bytes, "hex")}`
    : digestSha256InScript(bytes);
}

interface IHostProcess {
  /** Hands out a module of Node itself without an import, from version 22.3 on. */
  getBuiltinModule?(id: "node:crypto"): IHostCrypto | undefined;
}

interface IHostCrypto {
  hash(algorithm: "sha256", data: Uint8Array, encoding: "hex"): string;
}
