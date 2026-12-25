import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";

/** The 32 bytes that end an archive: SHA-256 of all before them. */
export function digestArchive(bytes: Uint8Array): Uint8Array {
  const text: string = digestSha256Bytes(bytes).slice("sha256:".length);
  return Uint8Array.from({ length: 32 }, (_, i) =>
    Number.parseInt(text.slice(2 * i, 2 * i + 2), 16),
  );
}
