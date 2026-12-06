import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanMaterialContactArrival } from "./prepareHumanMaterialContactArrival";

const material = (clearance: number) => ({ clearance }) as IAutoMovieMotionHumanContactWindow.IMaterial;
const arrival = prepareHumanMaterialContactArrival(2);

test("arrives where the clearance first closes, with the material read there", () => {
  const found = arrival((t: number) => material(1 - t));
  assert.ok(found !== undefined && nclose(found.time, 1, 1e-5));
  assert.ok(found!.material.clearance <= 0 && found!.material.clearance >= -1e-4);
});

test("finds no arrival when touching from the start, never closing, or without material", () => {
  assert.equal(arrival(() => material(-0.1)), undefined);
  assert.equal(arrival(() => material(0.2)), undefined);
  assert.equal(arrival(() => undefined), undefined);
});
