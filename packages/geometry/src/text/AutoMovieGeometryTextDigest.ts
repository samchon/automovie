import { digestRenderText } from "../internal/render-id-encoding/digestRenderText";

/** Digests of text that every host computes alike. */
export namespace AutoMovieGeometryTextDigest {
  /**
   * SHA-256 over a string's UTF-8 bytes, as `sha256:` and lowercase hexadecimal.
   *
   * It is computed in TypeScript and synchronously, so a browser and a server
   * get the same digest as `createHash("sha256")` in Node.js.
   */
  export function sha256(text: string): string {
    return digestRenderText(text);
  }
}
