import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { affordanceOperate } from "./affordanceOperate";

describe("affordanceOperate", () => {
  // A wall button ahead of the right shoulder, within the standing arm.
  async function press(seed: string, p: number, styleSeed?: string): Promise<IAutoMovieMotionHumanPrepared> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanOperate.IParams = {
      kind: {
        kind: "button",
        at: {
          kind: "point",
          at: {
            x: -body.measure.shoulderHalfWidth,
            y: body.measure.shoulderHeight - 0.1,
            z: 0.45 * (body.measure.upperArm + body.measure.forearm),
          },
          frame: "world",
        },
      },
    };
    return affordanceOperate({
      ...motionActionContext<IAutoMovieMotionHumanOperate.IParams>(body, params, { seed }),
      skill: motionActionContext.skill(p, seed),
      ...(styleSeed === undefined ? {} : { styleSeed }),
    });
  }

  function value(motion: IAutoMovieMotionHumanPrepared, key: string, nth: number = 0): number {
    const uses: IAutoMovieMotionHumanVariation.IUse[] = motion.variations.filter(
      (u: IAutoMovieMotionHumanVariation.IUse): boolean => u.key === key,
    );
    assert.ok(uses[nth] !== undefined, `${key} #${nth} is reported`);
    return uses[nth]!.value;
  }

  function relative(xs: readonly number[]): number {
    const mean: number = xs.reduce((a: number, b: number): number => a + b, 0) / xs.length;
    const variance: number =
      xs.reduce((sum: number, x: number): number => sum + (x - mean) ** 2, 0) / (xs.length - 1);
    return Math.sqrt(variance) / mean;
  }

  test("replays the same operation for the same seed and skill", async () => {
    const a: IAutoMovieMotionHumanPrepared = await press("take", 2 / 3);
    const b: IAutoMovieMotionHumanPrepared = await press("take", 2 / 3);
    assert.deepEqual(a.variations, b.variations);
    assert.equal(a.end, b.end);
  });

  test("times the operation differently under another take seed", async () => {
    const a: IAutoMovieMotionHumanPrepared = await press("take-a", 2 / 3);
    const b: IAutoMovieMotionHumanPrepared = await press("take-b", 2 / 3);
    assert.notEqual(value(a, "operate.rate"), value(b, "operate.rate"));
    assert.notEqual(value(a, "operate.dwell"), value(b, "operate.dwell"));
    assert.notEqual(a.end, b.end);
  });

  test("times the operation differently for another character in the same take", async () => {
    const a: IAutoMovieMotionHumanPrepared = await press("take", 2 / 3, "persona-a");
    const b: IAutoMovieMotionHumanPrepared = await press("take", 2 / 3, "persona-b");
    assert.notEqual(value(a, "operate.rate"), value(b, "operate.rate"));
    assert.notEqual(a.end, b.end);
  });

  test("operates with the dominant hand when the author names none", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanOperate.IParams = {
      kind: {
        kind: "button",
        at: {
          kind: "point",
          at: { x: 0, y: body.measure.shoulderHeight - 0.1, z: 0.45 * (body.measure.upperArm + body.measure.forearm) },
          frame: "world",
        },
      },
    };
    // The arms the operation drives, as its posture tracks declare them: an
    // arm only hung or swung is left out of `driven`.
    function arms(hand: "left" | "right"): string[] {
      const motion: IAutoMovieMotionHumanPrepared = affordanceOperate({
        ...motionActionContext<IAutoMovieMotionHumanOperate.IParams>(body, params, { seed: "take" }),
        dominance: { hand, foot: hand },
      });
      return [
        ...new Set(
          motion.tracks.flatMap((t) =>
            t.type === "posture"
              ? t.driven.filter((c): boolean => c === "leftArm" || c === "rightArm")
              : [],
          ),
        ),
      ];
    }
    assert.deepEqual(arms("left"), ["leftArm"]);
    assert.deepEqual(arms("right"), ["rightArm"]);
  });

  test("dwells longer and scatters more for a novice than an elite", async () => {
    const novice: IAutoMovieMotionHumanPrepared[] = [];
    const elite: IAutoMovieMotionHumanPrepared[] = [];
    for (let i: number = 0; i < 16; ++i) {
      novice.push(await press(`spread-${i}`, 0));
      elite.push(await press(`spread-${i}`, 1));
    }
    function spread(motions: IAutoMovieMotionHumanPrepared[], key: string): number {
      return relative(motions.map((m: IAutoMovieMotionHumanPrepared): number => value(m, key)));
    }
    for (const key of ["operate.rate", "operate.dwell"])
      assert.ok(spread(novice, key) > spread(elite, key), `${key}: ${spread(novice, key)} vs ${spread(elite, key)}`);
    const mean = (ms: IAutoMovieMotionHumanPrepared[]): number =>
      ms.reduce((sum: number, m: IAutoMovieMotionHumanPrepared): number => sum + m.end, 0) / ms.length;
    assert.ok(mean(novice) > mean(elite), `novice ${mean(novice)} s, elite ${mean(elite)} s`);
  });
});
