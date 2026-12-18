import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanChance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { decideHumanChance } from "./decideHumanChance";

const SOLDIERS: string[] = ["a", "b", "c", "d", "e", "f"];

describe("decideHumanChance", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("falls at its rate, always at one, never at zero, and the same way again", () => {
    const falls = (rate: number): boolean[] =>
      Array.from({ length: 400 }, (_, i) => happens(rated(rate), "a", `${i}`));
    const share = falls(0.3).filter(Boolean).length / 400;
    // Four standard errors of 400 draws at 0.3.
    assert.ok(Math.abs(share - 0.3) < 4 * Math.sqrt((0.3 * 0.7) / 400), `${share}`);
    assert.deepEqual(falls(0.3), falls(0.3));
    assert.ok(falls(1).every(Boolean));
    assert.ok(!falls(0).some(Boolean));
  });

  test("falls on exactly the count, whoever asks, and another seed chooses others", () => {
    const chosen = (seed: string, count: number): string[] =>
      SOLDIERS.filter((subject) => happens(drawn(count, seed), subject, "0"));
    for (let count: number = 0; count <= SOLDIERS.length; ++count)
      assert.equal(chosen("volley", count).length, count);
    const groups = new Set(
      Array.from({ length: 200 }, (_, i) => chosen(`${i}`, 2).join("")),
    );
    // Two of six fall in fifteen ways.
    assert.equal(groups.size, 15);
    assert.ok(!happens(drawn(6, "volley"), "stranger", "0"));
  });

  test("refuses a rate that is no probability and a count the group cannot give", () => {
    const axis = (chance: IAutoMovieMotionHumanChance): string | undefined => {
      const result = decideHumanChance(occurrence("a", "0"), chance, "instead.when");
      assert.ok(!result.success);
      return result.errors[0]?.axis;
    };
    for (const rate of [-0.1, 1.1, NaN])
      assert.equal(axis(rated(rate)), "instead.when.rate");
    for (const count of [-1, 1.5, 7, NaN])
      assert.equal(axis(drawn(count, "volley")), "instead.when.count");
  });

  function happens(
    chance: IAutoMovieMotionHumanChance,
    subject: string,
    seed: string,
  ): boolean {
    return requireMotionValue(
      decideHumanChance(occurrence(subject, seed), chance, "instead.when"),
    ).happens;
  }

  function occurrence(
    subject: string,
    seed: string,
  ): IAutoMovieMotionHumanActionContext {
    return {
      ...motionActionContext(body, {}),
      subject,
      random: (key) =>
        AutoMovieCoreRandom.createRandom(
          AutoMovieCoreRandom.deriveSeed(seed, subject, key),
        ),
    };
  }
});

function rated(rate: number): IAutoMovieMotionHumanChance {
  return {
    type: "rate",
    key: "rifle.misfire",
    rate,
    source: { type: "cited", citation: "a trial" },
  };
}

function drawn(count: number, seed: string): IAutoMovieMotionHumanChance {
  return { type: "drawn", key: "rifle.misfire", among: SOLDIERS, count, seed };
}
