import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { decodePpmImage } from "./decodePpmImage";

test("counts the exact final delimiter and retains whitespace-like raster bytes", (): void => {
  const header: Uint8Array = new TextEncoder().encode("P6\n1 1\n255\n");
  const bytes: Uint8Array = new Uint8Array(header.length + 3);
  bytes.set(header);
  bytes.set([0x23, 0x20, 0x0a], header.length);
  const options: IAutoMoviePpmImageDecodeOptions = {
    maxHeaderBytes: header.length,
    maxPixels: 1,
    transfer: "srgb",
  };
  const image: IAutoMovieRgb8Image = decodePpmImage(bytes, options);
  assert.deepEqual(image.rgb8, Uint8Array.of(0x23, 0x20, 0x0a));
  assert.throws(
    () => decodePpmImage(bytes, { ...options, maxHeaderBytes: header.length - 1 }),
    /header budget/u,
  );
});
