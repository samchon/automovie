import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";

/** Convert the oral tessellation tolerance from recipe millimetres to mesh metres. */
export function humanMouthPartChord(
  params: Pick<IHumanMouthConstructionParams, "partChordMm">,
): number {
  return params.partChordMm / 1000;
}
