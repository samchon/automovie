import type { IAutoMovieModelOutput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { INumberedRig } from "./INumberedRig";
import { listTargetShares } from "./listTargetShares";

const RIG: Pick<INumberedRig, "coordinates"> = {
  coordinates: ["turn", "smile", "Blink", "breath", "press"].map((of, number) => ({
    of, axis: number === 0 ? "turn" : null, link: number === 0 ? 1 : -1, motion: number === 0 ? "turn" : "channel",
    unit: number === 0 ? "deg" : "share", least: 0, most: 1, rest: 0, by: null,
  })),
};

test("gives a target the channels of its name, or those that the model states for it", (): void => {
  const outputs: readonly Pick<IAutoMovieModelOutput, "channel" | "factor" | "to">[] = [
    { channel: "breath", factor: 0.1, to: { type: "scale", part: "chest", axis: "y" } },
    { channel: "press", factor: 2, to: { type: "morph", target: "smile" } },
    { channel: "lost", factor: 1, to: { type: "morph", target: "smile" } },
  ];
  assert.deepEqual(
    listTargetShares(["smile", "blink", "press", "#scale.y chest", "turn"], RIG, outputs),
    [
      [{ channel: 4, factor: 2 }, { channel: 1, factor: 1 }],
      // Letters may differ in their case, unless a target has the very name.
      [{ channel: 2, factor: 1 }],
      // A channel with a stated output no longer moves the target of its name.
      [],
      [{ channel: 3, factor: 0.1 }],
      // A joint is no channel.
      [],
    ],
  );
  assert.deepEqual(listTargetShares(["blink", "Blink"], RIG), [[], [{ channel: 2, factor: 1 }]]);
});
