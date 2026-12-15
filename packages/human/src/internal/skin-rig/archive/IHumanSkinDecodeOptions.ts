/** Options controlling prepared skin archive decoding. */
export interface IHumanSkinDecodeOptions {
  /**
   * Optional SHA-256 trailer digest function (`32` raw bytes) over the
   * safetensors header and payload, allowing Node hosts to supply native
   * `crypto.createHash("sha256")` without adding `node:` imports to
   * `@automovie/human`. Defaults to the pure-JS SHA-256 implementation.
   */
  readonly digest?: (payload: Uint8Array) => Uint8Array;
}
