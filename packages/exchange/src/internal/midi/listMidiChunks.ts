import type { IMidiChunk } from "./IMidiChunk";

/**
 * List the chunks of a file to its end, whatever their type.
 *
 * @reference Standard MIDI Files 1.0 (RP-001), "Chunks"
 */
export function listMidiChunks(bytes: Uint8Array): IMidiChunk[] {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const chunks: IMidiChunk[] = [];
  let at: number = 0;
  while (at + 8 <= bytes.length) {
    const start: number = at + 8;
    const stated: number = start + view.getUint32(at + 4);
    const end: number = Math.min(stated, bytes.length);
    chunks.push({
      id: String.fromCharCode(...bytes.subarray(at, at + 4)),
      start,
      end,
      missing: stated - end,
    });
    at = end;
  }
  return chunks;
}
