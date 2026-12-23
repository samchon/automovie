/** What tells one padded blade silhouette from another beside its sizes. */
export interface IStageBladeProfile {
  /** A bell round the fingers, a disc over them or a bar across them. */
  guard: "bell" | "disc" | "cross";

  /** Colour of the blade. */
  color: string;

  /** How the handle is held. */
  hold: "power" | "two-hand";

  /** Whether the silhouette cuts, and so publishes its striking part. */
  cuts: boolean;
}
