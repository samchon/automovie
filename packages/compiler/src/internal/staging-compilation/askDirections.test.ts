import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IAskedDirection } from "./IAskedDirection";
import { askDirections } from "./askDirections";

const BLOCK = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] });

/** What a relation from the begin to 1 s asks of its directions. */
function ask(hold: IAutoMovieDirections, had: () => Float64Array): readonly IAskedDirection[] {
  const { location } = momentAt("begin", 0);
  return withTimed({
    ...TRIAL_SETTING, id: "asks", end: atMoment("end"), bodies: [placeBody("one", BLOCK, {}, true), placeBody("other", BLOCK, { place: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } })],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.25), momentAt("late", 0.75), momentAt("end", 1),
      { type: "relation", id: "holds", location, meet: "frames", a: onBody("one"), b: onBody("other"), during: spanOf(atMoment("begin"), atMoment("end")), hold },
    ],
  }, ({ staging, schedule: { seconds } }) => askDirections(staging, seconds, 4, had));
}
function at(curve: IAutoMovieStagedCurve | null, second: number): number {
  assert.ok(curve);
  const out: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", out);
  return out[0]!;
}

describe("What a relation asks of the six numbers between its frames", (): void => {
  test("each direction reads its own keys, whatever stands before it", (): void => {
    const key = (moment: string, value: number, rate: number) => ({ at: atMoment(moment), value, rate });
    const [x, y, z, turnY, turnZ, ...more] = ask({
      x: { type: "held", value: { keys: [key("begin", 0, 0.4), key("end", 0.4, 0.4)] } },
      y: { type: "kept", at: atMoment("begin") },
      z: { type: "bounded", least: { keys: [key("middle", -1, 2), key("late", 0, 2)] }, most: 3 },
      turnX: { type: "open" },
      turnZ: { type: "held", value: { keys: [key("begin", 10, 20), key("end", 30, 20)] } },
    }, () => Float64Array.of(7, 0.3, 7, 7, 7, 7));
    assert.deepEqual([x, y, z, turnY, turnZ].map((one) => one!.axis), [0, 1, 2, 4, 5]);
    assert.deepEqual([more.length, x!.still, y!.still, z!.still, turnY!.still, turnZ!.still], [0, null, 0.3, null, 0, null]);
    near(at(x!.least, 0.5), 0.2, 1e-9, "x in the middle");
    near(at(z!.least, 0.5), -0.5, 1e-9, "the least z between its keys");
    near(at(z!.most, 0.5), 3, 1e-9, "the greatest z");
    near(at(turnZ!.most, 0.5), 20, 1e-9, "the turn in the middle");
    assert.equal(x!.least, x!.most);
  });

  test("the begin is asked only where something is kept", (): void => {
    const asked = ask({ x: { type: "held", value: 0.2 }, y: { type: "open" } }, () => assert.fail("nothing is kept"));
    assert.deepEqual(asked.map(({ axis, still }) => [axis, still]), [[0, 0.2], [2, 0], [3, 0], [4, 0], [5, 0]]);
  });
});
