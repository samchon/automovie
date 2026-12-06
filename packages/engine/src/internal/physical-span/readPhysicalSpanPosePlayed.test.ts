import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { readPhysicalSpanPosePlayed } from "./readPhysicalSpanPosePlayed";

describe("readPhysicalSpanPosePlayed", () => {
  const sample = { root: "sample" };
  const bound = {
    spans: [{ played: { time: 0.5, sample } }, {}],
  } as unknown as Pick<IAutoMovieEnginePhysicalBinding, "spans">;

  test("reuses the sample played at the same second", () => {
    assert.equal(readPhysicalSpanPosePlayed(bound, 0, 0.5), sample);
  });

  test("reuses nothing at another second, an unplayed span or a missing span", () => {
    assert.equal(readPhysicalSpanPosePlayed(bound, 0, 0.75), undefined);
    assert.equal(readPhysicalSpanPosePlayed(bound, 1, 0.5), undefined);
    assert.equal(readPhysicalSpanPosePlayed(bound, 2, 0.5), undefined);
  });
});
