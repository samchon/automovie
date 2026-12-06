import type { IAutoMoviePatternPlacement } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { summarize } from "./summarize";

function placed(area: number, u: number, v: number, cut: IAutoMoviePatternPlacement["cut"]): IAutoMoviePatternPlacement {
  return { area, size: { u, v }, cut } as IAutoMoviePatternPlacement;
}

void test("counts whole and cut modules and books the waste against consumed modules", (): void => {
  assert.deepEqual(
    summarize("floor", [placed(1, 1, 1, "none"), placed(0.25, 1, 1, "boundary")], 1.5),
    {
      zone: "floor", modules: 2, whole: 1, cut: 1,
      coveredArea: 1.25, consumedArea: 2, wasteArea: 0.75, netRegionArea: 1.5,
    },
  );
});

void test("reports an empty zone with zero quantities", (): void => {
  assert.deepEqual(summarize("empty", [], 2), {
    zone: "empty", modules: 0, whole: 0, cut: 0,
    coveredArea: 0, consumedArea: 0, wasteArea: 0, netRegionArea: 2,
  });
});
