/**
 * How a run clips a face: alone, or `across` two trims with its partner.
 *
 * An `across` run waits for its partner before either trim is updated.
 */
export type SolidClipDisposition = "clipped" | "across";
