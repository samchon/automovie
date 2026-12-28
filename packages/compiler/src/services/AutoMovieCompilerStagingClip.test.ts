import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createClippedWalk } from "../internal/test/clip/createClippedWalk";
import type { IClippedWalkLeg } from "../internal/test/clip/IClippedWalkLeg";
import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { createTrialReader } from "../internal/test/trial/createTrialReader";

/*
 * A recorded walk goes through the whole compilation on rigs with legs of other lengths.
 * The recording is made by formulas, so every expected place is a law.
 */

/** Metres that a foot may leave its place, and metres per second that it may have at both ends of a stance. */
const NEAR: number = 0.001;
const STILL: number = 0.01;

/** Four legs in two pairs, or the first two of them. */
const walker = (lengths: readonly number[]): readonly IClippedWalkLeg[] => lengths.map((length, index) => ({
  id: `leg-${index}`, length, hip: { x: index % 2 ? 0.2 : -0.2, z: -0.8 * Math.floor(index / 2) },
  ahead: index < 2 ? 1 : -1, phase: (index % 2) / 2,
}));

const held = (hold: IAutoMovieDirections | undefined, direction: "x" | "z"): number => {
  const one = hold?.[direction];
  assert.ok(one?.type === "held" && typeof one.value === "number", `${direction} is held at a number`);
  return one.value;
};

/** Metres of a site from a place on the ground. */
const off = (reader: ITrialReader, site: string, { x, z }: { readonly x: number; readonly z: number }, second: number, side: "left" | "right" = "right"): number => {
  const { position } = reader.frame("walker", site, second, side);
  return Math.hypot(position.x - x, position.y, position.z - z);
};

describe("A recorded walk through the whole compilation", (): void => {
  const bodies: readonly (readonly [label: string, lengths: readonly number[]])[] = [
    ["four legs of two lengths", [0.5, 0.5, 0.6, 0.6]],
    ["two legs that are shorter than the recorded ones", [0.7, 0.7]],
    ["two legs of which one is shorter", [0.7, 1]],
  ];
  for (const [label, lengths] of bodies)
    test(`${label} stand without a slip while the recording stood`, (): void => {
      const legs: readonly IClippedWalkLeg[] = walker(lengths);
      const { fit, staging, stances } = createClippedWalk(legs);
      const { scale } = fit.report;
      assert.ok(Math.abs(scale - lengths.reduce((sum, length) => sum + length, 0) / lengths.length) < 1e-9);
      const reader: ITrialReader = createTrialReader(staging);
      assert.ok(Math.abs(reader.end - 3) < 1e-9);

      const relations = fit.statements.flatMap((statement) => (statement.type === "relation" ? [statement] : []));
      assert.equal(relations.length, stances.length);
      relations.forEach(({ id, hold }, index) => {
        const { leg, start, end, place, above } = stances[index]!;
        const site: string = `${leg}-tip`;
        const stood = { x: held(hold, "x"), z: held(hold, "z") };
        // The carrier goes in the common scale and the leg in its own length, for one metre of the recorded leg.
        // Over a whole stance the foot is on average under its first joint. One that the recording cuts is not.
        const along: number = scale * above + legs.find(({ id: name }) => name === leg)!.length * (place.z - above);
        assert.ok(Math.hypot(stood.x - scale * place.x, stood.z - along) < NEAR, `${id} holds the mean place`);
        const [span, ...others] = reader.spans(id);
        assert.ok(span !== undefined && others.length === 0, `${id} holds once`);
        assert.ok(Math.abs(span.start - start) <= NEAR && Math.abs(span.end - end) <= NEAR, `${id} holds in its time`);
        for (let step: number = 0; step <= 50; ++step) {
          const second: number = span.start + (step / 50) * (span.end - span.start);
          const away: number = off(reader, site, stood, second, step === 50 ? "left" : "right");
          assert.ok(away <= NEAR, `${id} is ${away} m off at ${second}`);
        }
        // How far the foot goes in the first and in the last millisecond of its stance.
        const moment: number = 0.001;
        for (const [from, to] of [[span.start, span.start + moment], [span.end - moment, span.end]] as const) {
          const [one, other] = [reader.frame("walker", site, from, "right").position, reader.frame("walker", site, to, "left").position];
          assert.ok(Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z) / moment <= STILL, `${id} moves at ${from}`);
        }
        for (const second of [span.start, span.end]) {
          if (second <= 0 || second >= reader.end) continue;
          for (const joint of ["upper", "lower"]) {
            const rate = (side: "left" | "right"): number => reader.rate("walker", `${leg}-${joint}.bend`, second, side);
            assert.ok(Math.abs(rate("left") - rate("right")) <= 1e-6, `${leg}-${joint} changes its speed at once at ${second}`);
          }
        }
      });

      const way = fit.statements.find((statement) => statement.type === "path");
      assert.ok(way?.type === "path" && way.course.type === "points");
      for (const { at, place } of way.course.points) {
        assert.ok(at?.type === "instant" && (at.offset === undefined || typeof at.offset === "number"));
        const { position } = reader.frame("walker", null, at.offset ?? 0);
        assert.ok(Math.hypot(position.x - place.x, position.y - place.y, position.z - place.z) <= NEAR, `the root misses its place at ${at.offset}`);
      }
    });

  test("without its relations the fit plays as the recording, and nothing is corrected", (): void => {
    const { staging, stances } = createClippedWalk(walker([1, 1, 1, 1]));
    const reader: ITrialReader = createTrialReader({ ...staging, report: ["corrections"], statements: staging.statements.filter(({ type }) => type !== "relation") });
    assert.deepEqual([reader.compiled.report.corrections, reader.compiled.report.rounds], [[], []]);
    for (const { leg, start, end, place } of stances)
      for (let frame: number = 0; frame <= Math.round(60 * (end - start)); ++frame) {
        // The recording has 60 keys in a second. The keys of the fit may use the whole tolerance and its samples half of it.
        const away: number = off(reader, `${leg}-tip`, place, start + frame / 60);
        assert.ok(away <= 1.5 * NEAR, `${leg} is ${away} m off`);
      }
  });
});
