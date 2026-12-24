const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Turn the bytes of elements from the order of this machine into the order of the
 * file, or back. On a machine of the same order the given bytes return.
 */
export function littleEndian<Buffer extends ArrayBufferLike>(
  bytes: Uint8Array<Buffer>,
  size: number,
): Uint8Array<Buffer | ArrayBuffer> {
  if (IS_LITTLE_ENDIAN || size === 1) return bytes;
  const turned: Uint8Array<ArrayBuffer> = new Uint8Array(bytes.length);
  for (let at: number = 0; at < bytes.length; at += size)
    for (let byte: number = 0; byte < size; ++byte)
      turned[at + byte] = bytes[at + size - 1 - byte]!;
  return turned;
}
