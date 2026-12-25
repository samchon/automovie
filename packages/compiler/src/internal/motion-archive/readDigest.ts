/** Read the 32 bytes of a digest as the text that the digest function gives. */
export function readDigest(bytes: Uint8Array, place: number): string {
  let digest: string = "sha256:";
  for (const byte of bytes.subarray(place, place + 32))
    digest +=
    byte.toString(16).padStart(2, "0");
  return digest;
}
