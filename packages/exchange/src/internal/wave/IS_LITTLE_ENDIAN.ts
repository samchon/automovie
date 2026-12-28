/** Whether the host stores multi-byte typed arrays in little-endian byte order. */
export const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
