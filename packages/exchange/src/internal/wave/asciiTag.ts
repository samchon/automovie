/** Read the four-byte RIFF tag at the current chunk boundary. */
export function asciiTag(bytes: Uint8Array, offset: number): string {
  let text: string = "";
  for (let index: number = offset; index < offset + 4; ++index) {
    const byte: number = bytes[index]!;
    text += byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : ".";
  }
  return text;
}
