/** Write a digest as its 32 bytes. */
export function writeDigest(
  bytes: Uint8Array,
  place: number,
  digest: string,
): void {
  for (let i: number = PREFIX.length; i < digest.length; i += 2)
    bytes[place +
      (i -
      PREFIX.length) / 2] =
      Number.parseInt(digest.slice(i, i + 2), 16);
}

const PREFIX: string = "sha256:";
