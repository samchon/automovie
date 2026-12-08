import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { HUMAN_GUARD_RANGES } from "./HUMAN_GUARD_RANGES";
import type { IHumanGuardForm } from "./IHumanGuardForm";
import { readHumanGuardForm } from "./readHumanGuardForm";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const KEYS: readonly (keyof IHumanGuardForm)[] = Object.keys(
  HUMAN_GUARD_RANGES,
) as (keyof IHumanGuardForm)[];

/** A take's context at skill `p` (0 novice, 1 elite) and seed. */
async function context(p: number, seed: string): Promise<IAutoMovieMotionHumanActionContext> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  return { ...motionActionContext(body, {}, { seed }), skill: motionActionContext.skill(p, seed) };
}

/** Each quantity's spread over seeds, as a share of its mean. */
async function spread(p: number): Promise<Record<keyof IHumanGuardForm, number>> {
  const forms: IHumanGuardForm[] = [];
  for (let i: number = 0; i < 40; ++i)
    forms.push(readHumanGuardForm(await context(p, `take-${i}`)).form);
  return Object.fromEntries(
    KEYS.map((key) => {
      const values: number[] = forms.map((form) => form[key]);
      const mean: number = values.reduce((a, b) => a + b, 0) / values.length;
      const deviation: number = Math.sqrt(
        values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length,
      );
      return [key, deviation / mean];
    }),
  ) as Record<keyof IHumanGuardForm, number>;
}

describe("readHumanGuardForm", () => {
  test("replays one seed exactly and stands another seed's take differently", async () => {
    const a = readHumanGuardForm(await context(2 / 3, "take-a"));
    assert.deepEqual(readHumanGuardForm(await context(2 / 3, "take-a")), a);
    const b = readHumanGuardForm(await context(2 / 3, "take-b")).form;
    for (const key of KEYS) assert.notEqual(b[key], a.form[key], key);
    assert.equal(a.variations.length, KEYS.length);
  });

  test("stands a novice's takes more spread than an elite's, around the novice and elite values", async () => {
    const novice = await spread(0);
    const elite = await spread(1);
    for (const key of KEYS)
      assert.ok(novice[key] > elite[key], `${key}: novice ${novice[key]} elite ${elite[key]}`);
    const seed = "take-a";
    for (const [p, end] of [
      [0, "novice"],
      [1, "elite"],
    ] as const)
      for (const key of KEYS) {
        const range = HUMAN_GUARD_RANGES[key];
        const value: number = readHumanGuardForm(await context(p, seed)).form[key];
        // Within the two-spread truncation of the scatter at that end.
        const scatter: number = range.scatter[p === 0 ? 0 : 1];
        assert.ok(
          Math.abs(value - range[end]) <= 2 * scatter * range[end] + 1e-12,
          `${key} at ${end}: ${value}`,
        );
      }
  });
});
