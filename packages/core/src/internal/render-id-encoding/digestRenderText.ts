import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodeUtf8Bytes } from "./encodeUtf8Bytes";

/**
 * SHA-256 of a string's UTF-8 bytes, as `sha256:` and lowercase hexadecimal,
 * so the same text digests as `createHash("sha256")` does on the capture side.
 */
export function digestRenderText(text: string): string {
  return digestSha256Bytes(Uint8Array.from(encodeUtf8Bytes(text)));
}
