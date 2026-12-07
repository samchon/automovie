import type { AutoMovieHumanSide } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IWalkStepFootScheduled } from "../walk-step-schedule/IWalkStepFootScheduled";
import type { IWalkLocomoteSwingsSteps } from "./IWalkLocomoteSwingsSteps";
import { walkLocomoteSwings } from "./walkLocomoteSwings";

describe("walkLocomoteSwings", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const placement = context.entry.feet.left;

  /**
   * Two steps: the right foot stands from 0 to 0.6 s and again from 1.2 s, the
   * left from 0 to 0.2 s and again from 0.8 s; between stances a foot swings
   * from the earlier stance's end to the later's start.
   */
  function steps(): { schedule: IWalkLocomoteSwingsSteps; reads: number[] } {
    const reads: number[] = [];
    const stances: IWalkLocomoteSwingsSteps["stances"] = [
      { side: "left", start: 0, end: 0.2 },
      { side: "right", start: 0, end: 0.6 },
      { side: "left", start: 0.8, end: 1.6 },
      { side: "right", start: 1.2, end: 1.6 },
    ];
    const foot = (side: AutoMovieHumanSide, t: number): IWalkStepFootScheduled => {
      reads.push(t);
      const left: boolean = side === "left";
      const [off, on] = left ? [0.2, 0.8] : [0.6, 1.2];
      return t > off && t < on
        ? { placement, toes: 0, swing: { u: (t - off) / (on - off), off, on, place: left ? 1 : 2 } }
        : { placement, toes: 0 };
    };
    return {
      schedule: { stances, foot },
      reads,
    };
  }

  test("lists each swing into a later stance once, in toe-off order", () => {
    const { schedule } = steps();
    assert.deepEqual(walkLocomoteSwings(schedule), [
      { side: "left", place: 1, off: 0.2, on: 0.8 },
      { side: "right", place: 2, off: 0.6, on: 1.2 },
    ]);
  });

  test("reads each swing midway between the stances around it", () => {
    const { schedule, reads } = steps();
    walkLocomoteSwings(schedule);
    // (0.2 + 0.8) / 2 and (0.6 + 1.2) / 2; the opening stances read nothing.
    assert.deepEqual(reads, [0.5, (0.6 + 1.2) / 2]);
  });

  test("lists no swing for a stance the schedule shows none before", () => {
    const { schedule } = steps();
    const still: IWalkLocomoteSwingsSteps = {
      ...schedule,
      foot: () => ({ placement, toes: 0 }),
    };
    assert.deepEqual(walkLocomoteSwings(still), []);
  });
});
