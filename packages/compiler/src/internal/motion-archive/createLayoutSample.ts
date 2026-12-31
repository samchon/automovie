import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { HEADER } from "./HEADER";

/** One value for each thing that the encoder tells apart, with its tables and the fields of the header. */
export function createLayoutSample(): Readonly<Record<string, unknown>> {
  const hole: unknown[] = [1];
  hole[2] = 2;
  return {
    header: HEADER,
    kinds: AutoMovieGeometryPlainContentOperations.PLAIN_KINDS,
    buffers: [...AutoMovieGeometryPlainContentOperations.PLAIN_BUFFERS].map(([name, { width }]) => ({ name, width })),
    absent: undefined,
    nothing: null,
    truths: [true, false],
    numbers: [-0, 1.5],
    // One half of a surrogate pair. UTF-8 cannot hold it.
    text: "\ud800",
    hole,
    map: new Map([["a", 1], ["b", 2]]),
    large: 12n,
    arrays: [
      Uint8Array.of(1, 2), Uint8ClampedArray.of(1, 2), Int8Array.of(1, 2),
      Uint16Array.of(1, 2), Int16Array.of(1, 2), Uint32Array.of(1, 2), Int32Array.of(1, 2),
      Float32Array.of(1, 2), Float64Array.of(1, 2),
      BigInt64Array.of(1n, 2n), BigUint64Array.of(1n, 2n),
      Uint8Array.of(1, 2).buffer, new DataView(Uint8Array.of(1, 2).buffer),
    ],
  };
}
