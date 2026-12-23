/** One texture of a morph layout. */
export interface IMorphTexture {
  /** `offsets` finds the entries of a vertex, `entries` holds its changes. */
  readonly role: "positionOffsets" | "positionEntries" | "normalOffsets" | "normalEntries";
  readonly width: number;
  readonly height: number;
  readonly texelBytes: number;
}
