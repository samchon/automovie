import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import assert from "node:assert/strict";
import { test } from "vitest";

import { replaceConstructionSurfaceJet } from "./replaceConstructionSurfaceJet";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

test("split correction reads a point capability once and never projects the old point", (): void => {
  const refusal: ReturnType<typeof refuseGeometry> = refuseGeometry("surface", "split");
  const base: IAutoMovieSolidSurface = {
    name: "band", orientation: 1,
    jet(): never { throw new Error("old jet"); },
  };
  assert.equal(replaceConstructionSurfaceJet(base, () => refusal).point, undefined);
  for (const enumerable of [true, false]) {
    let reads: number = 0;
    const original: IAutoMovieSolidSurface = Object.defineProperty({ ...base }, "point", {
      enumerable,
      get(): NonNullable<IAutoMovieSolidSurface["point"]> {
        ++reads;
        return (): never => { throw new Error("original point"); };
      },
    });
    const corrected: IAutoMovieSolidSurface =
      replaceConstructionSurfaceJet(original, () => refusal);
    assert.equal(corrected.point?.(1, 2), refusal);
    assert.equal(reads, 1);
  }
});
