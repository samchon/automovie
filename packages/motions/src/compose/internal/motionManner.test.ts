import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieRandom,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { MOTION_MANNER_PRESETS } from "./MOTION_MANNER_PRESETS";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionManner } from "./motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";

test(
  "derives pace and hold factors from the manner and performer settings",
  () => {
    const ROUNDING: number = 1e-12;

    const H: number = 1e-6;

    const DIFFERENCE: number = 1e-6;

    const clock: IAutoMovieMotionClock = motionClock(3, [
      { name: "lift", time: 1 },
      { name: "plant", time: 2 },
    ]);
    function names(c: IAutoMovieMotionClock): string[] {
      return c.instants.map((i: IAutoMovieMotionClockInstant): string => i.name);
    }

    const random: IAutoMovieRandom =
      AutoMovieEngineRandom.createRandom("manner-axes");
    const context: Parameters<typeof motionManner>[0] = {
      skill: HumanSkill.resolve(
        { type: "level", level: "trained", axes: { timing: 1, path: 0 } },
        "manner-axes",
      ),
      random: (): IAutoMovieRandom => random,
    };

    const fast: ReturnType<typeof motionManner> = motionManner(context, {
      pace: 2,
    });
    const usual: ReturnType<typeof motionManner> = motionManner(context, {
      pace: 1,
    });
    assert.ok(
      nclose(fast.tempo, 0.5, ROUNDING) &&
      nclose(fast.hold, 0.5, ROUNDING) &&
      nclose(usual.tempo, 1, ROUNDING),
      "a pace's tempo",
    );

    const played: IAutoMovieMotionClock = motionMannerTime(clock, fast, {
      holds: [],
    });
    assert.ok(
      nclose(played.end, 1.5, ROUNDING) &&
      nclose(played.time("lift"), 0.5, ROUNDING) &&
      nclose(played.time("plant"), 1, ROUNDING) &&
      names(played).join() === names(clock).join(),
      "the instants at half their seconds, in order",
    );

    function progress(c: IAutoMovieMotionClock, t: number): number {
      return c.ratio("lift", "plant")(t);
    }
    function rate(c: IAutoMovieMotionClock, t: number): number {
      return (progress(c, t + H) - progress(c, t - H)) / (2 * H);
    }
    assert.ok(
      [1.25, 1.5, 1.75].every(
        (t: number): boolean =>
          nclose(progress(played, t / 2), progress(clock, t), ROUNDING) &&
          nclose(rate(played, t / 2), 2 * rate(clock, t), DIFFERENCE),
      ),
      "equal phase and the chain rule",
    );

    const weary: ReturnType<typeof motionManner> = motionManner(
      context,
      MOTION_MANNER_PRESETS.weary,
    );
    assert.ok(
      nclose(weary.tempo, 1.21 / 0.8, ROUNDING) &&
      nclose(weary.hold, (1.21 / 0.8) * 1.09, ROUNDING) &&
      names(motionMannerTime(clock, weary)).join() === names(clock).join(),
      "weary's tempo and hold, its instants kept",
    );

    const varied: ReturnType<typeof motionManner> = motionManner(context, {
      variation: 1,
    });
    const consistent: ReturnType<typeof motionManner> = motionManner(context, {
      variation: 1,
      consistency: 1,
    });
    const tempo: number = 1 + 0.05 * (2 * random.float(0) - 1);
    const extent: number = 2 * random.float(1) - 1;
    assert.ok(
      nclose(varied.tempo, tempo, ROUNDING) &&
      nclose(varied.extent, 1 + 0.2 * extent, ROUNDING) &&
      nclose(consistent.tempo, tempo, ROUNDING) &&
      nclose(consistent.extent, 1 + 0.08 * extent, ROUNDING),
      "timing controls tempo and path controls extent until explicitly overridden",
    );
  },
);
