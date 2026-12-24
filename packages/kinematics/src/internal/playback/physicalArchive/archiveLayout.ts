// Segment-major world states followed by a bounded native event stream.
const protocol: string = "automovie/3/rigid/1";
const encoder: TextEncoder = new TextEncoder();
const signature: Uint8Array = encoder.encode(protocol);
const digestLength: number = "sha256:".length + 64;
const headerLength: number = signature.length + digestLength + 8 + 8 + 4;
const recordLength: number = 13 * Float64Array.BYTES_PER_ELEMENT;

export const archiveLayout = {
  protocol,
  encoder,
  signature,
  digestLength,
  headerLength,
  recordLength,
};
