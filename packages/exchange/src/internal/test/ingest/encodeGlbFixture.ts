/** Encode the little-endian GLB framing independently of Ingest. */
export function encodeGlbFixture(
  source: string,
  bin: Uint8Array | null = null,
  jsonPaddingByte: number = 0x20,
  minimumPadding: number = 0,
): Buffer {
  const json: Buffer = Buffer.from(source, "utf8");
  const padding: number =
    minimumPadding + ((4 - ((json.length + minimumPadding) % 4)) % 4);
  const jsonLength: number = json.length + padding;
  const jsonEnd: number = 20 + jsonLength;
  const output: Buffer = Buffer.alloc(
    jsonEnd + (bin === null ? 0 : 8 + bin.length),
  );
  output.writeUInt32LE(0x46546c67, 0);
  output.writeUInt32LE(2, 4);
  output.writeUInt32LE(output.length, 8);
  output.writeUInt32LE(jsonLength, 12);
  output.writeUInt32LE(0x4e4f534a, 16);
  json.copy(output, 20);
  output.fill(jsonPaddingByte, 20 + json.length, jsonEnd);
  if (bin !== null) {
    output.writeUInt32LE(bin.length, jsonEnd);
    output.writeUInt32LE(0x004e4942, jsonEnd + 4);
    output.set(bin, jsonEnd + 8);
  }
  return output;
}
