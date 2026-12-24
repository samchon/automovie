import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { describe, test } from "vitest";

import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnValue } from "../test/trial/goalOnValue";
import type { ITrialReader } from "../test/trial/ITrialReader";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";

const { angle } = TRIAL_SETTING.tolerance;
const PERIOD: number = 1.3;
const whole = spanOf(atMoment("begin"), atMoment("end"));

/** A row of three hinges over 4 seconds. What is reached at 2 s is left to itself from there on. */
const play = (statements: readonly IAutoMovieStagingStatement[]): ITrialReader =>
  createTrialReader({
    ...TRIAL_SETTING, id: "row", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["low", "middle", "high"]), {}, true)],
    statements: [momentAt("begin", 0), momentAt("reached", 2), momentAt("end", 4), ...statements],
  });
const reach = (of: string, value: number): IAutoMovieStagingStatement =>
  goalOnValue({ id: `${of}-reaches`, at: atMoment("reached"), body: "row", of, axis: "turn", value, spread: 0 });

describe("Ways under an addition", (): void => {
  for (const phase of [0, 0.2, 0.4, 0.6, 0.8])
    test(`the sum of both meets the goal at phase ${phase} of a wave`, (): void => {
      const reader = play([
        reach("low", 30),
        addOver("sways", "row", "low", whole, { type: "wave", period: PERIOD, sines: [{ amplitude: 5, phase }] }, 0.5),
      ]);
      const wave = (second: number): number => 5 * Math.sin(2 * Math.PI * (second / PERIOD + phase));
      near(reader.value("row", "low.turn", 2), 30, 2 * angle, "at the goal");
      // Behind it the way stays, and the wave goes on over it.
      near(reader.value("row", "low.turn", 3), 30 - wave(2) + wave(3), 3 * angle, "behind the goal");
    });

  test("what no goal asks for keeps its whole addition", (): void => {
    const reader = play([
      reach("low", 30),
      addOver("sways", "row", "high", whole, { type: "wave", period: PERIOD, sines: [{ amplitude: 5, phase: 0 }] }, 0.5),
    ]);
    for (const second of [1, 2, 3])
      near(reader.value("row", "high.turn", second), 5 * Math.sin((2 * Math.PI * second) / PERIOD), 2 * angle, `at ${second} s`);
  });

  test("a row of trailing hinges meets all goals, and each trails between them", (): void => {
    const lag = (id: string, hinge: string, of: string): IAutoMovieStagingStatement =>
      addOver(id, "row", hinge, whole, { type: "lag", of: { body: "row", of, axis: "turn" }, delay: 0.5 });
    const reader = play([
      reach("low", 40), reach("middle", 20), reach("high", 10),
      lag("second", "middle", "low"), lag("third", "high", "middle"),
    ]);
    const value = (hinge: string, second: number): number => reader.value("row", `${hinge}.turn`, second);
    near(value("low", 2), 40, 2 * angle, "low");
    near(value("middle", 2), 20, 2 * angle, "middle");
    near(value("high", 2), 10, 2 * angle, "high");
    // Later the leader stands, so what it was ahead by at the goal is made up for.
    near(value("middle", 3.5), 20 + value("low", 2) - value("low", 1.5), 6 * angle, "middle behind the goal");
    near(value("high", 3.5), 10 + value("middle", 2) - value("middle", 1.5), 6 * angle, "high behind the goal");
  });
});
