/** Typed arrays store the low byte first on this host. */
export const GLTF_LITTLE_ENDIAN: boolean =
  new Uint8Array(Uint16Array.of(1).buffer)[0] === 1;
