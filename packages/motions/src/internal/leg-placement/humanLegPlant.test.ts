import type { IAutoMovieMotionClock } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanLeg } from "../limb-chain-placement/placeHumanLeg";
import { humanLegPlant } from "./humanLegPlant";

describe("humanLegPlant", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  // The plant reads only the clock's instants.
  const clock = { time: (name: string): number => (name === "lift" ? 0.5 : 1.25) } as unknown as IAutoMovieMotionClock;
  const at = context.entry.feet.left;

  test("plants the leg over the clock's window and reads the root as well as the leg", () => {
    const plant = humanLegPlant(body, clock, "left", ["lift", "land"], at);
    assert.deepEqual(plant.channels, ["leftLeg"]);
    assert.equal(plant.start, 0.5);
    assert.equal(plant.end, 1.25);
    assert.deepEqual(plant.reads, ["root", "leftLeg"]);
  });

  test("holds the foot planted at its placement throughout", () => {
    const plant = humanLegPlant(body, clock, "left", ["lift", "land"], at);
    const placed = placeHumanLeg({ body, side: "left", start: 0.5, end: 1.25, placement: () => at, planted: () => true });
    assert.deepEqual(plant.write(context.entry.posture, 1), placed.write(context.entry.posture, 1));
  });
});
