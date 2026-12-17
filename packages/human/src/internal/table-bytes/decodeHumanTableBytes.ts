/** Decode a source table's base64 text into its own buffer. */
export function decodeHumanTableBytes(text: string): Uint8Array<ArrayBuffer> {
  const binary: string = atob(text);
  const out: Uint8Array<ArrayBuffer> = new Uint8Array(binary.length);
  for (let i: number = 0; i < binary.length; ++i) out[i] = binary.charCodeAt(i);
  return out;
}
