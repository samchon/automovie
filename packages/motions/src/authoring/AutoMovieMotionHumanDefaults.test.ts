import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";

import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import {
  AutoMovieMotionHumanRefusal,
} from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";

/**
 * An act overrides a default only with a citation, and the override holds for
 * the context its part is passed beneath alone
 * (`AutoMovieMotionHumanDefaults.override`).
 *
 * Scenarios:
 *
 * 1. Overriding the hand-over overlap with 0.4 s returns a part with no
 *    track, event, contact or claim whose one use is the override, cited and
 *    overridden; a reading on the context over that part reads 0.4 s with
 *    the same basis.
 * 2. The context without the part, and another occurrence, still read the
 *    entry.
 * 3. An empty citation is refused on `overrides[0].citation`, and a key given
 *    twice on `overrides[1].key`, each with one repair.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the override, its scope and each refused axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the owner on two contexts of a stored body and reads the part, the readings and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The overriding value and citation are the test's own, so every reading is compared with what the test declared.
 */
describe("defaults override", () => {
  test("An act overrides a default only with a citation, and the override holds for the context its part is passed beneath alone (`AutoMovieMotionHumanDefaults.override`)", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {}, { seed: "one" });
    const other = motionActionContext(body, {}, { seed: "two" });
    const citation: string = "test: a slower partner";
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanDefaults.override(context, {
        overrides: [{ key: "handover.overlap", value: 0.4, citation }],
      });
    const read: IAutoMovieMotionHumanDefault.IValued =
      AutoMovieMotionHumanDefaults.value(
        AutoMovieMotionHumanAuthoring.over(context, [part]),
        { key: "handover.overlap" },
      );
    assert.ok(part.tracks.length === 0 &&
        part.events.length === 0 &&
        part.contacts.length === 0 &&
        part.claims.length === 0 &&
        part.defaults.length === 1 &&
        part.defaults[0]!.key === "handover.overlap" &&
        part.defaults[0]!.value === 0.4 &&
        part.defaults[0]!.overridden &&
        read.value === 0.4 &&
        read.use.overridden &&
        read.use.source.type === "cited" &&
        read.use.source.citation === citation, "the override's part reports it and a later reading takes it");
    assert.ok([context, other].every(
        (without: IAutoMovieMotionHumanActionContext): boolean =>
          AutoMovieMotionHumanDefaults.value(without, {
            key: "handover.overlap",
          }).value ===
          AutoMovieMotionHumanDefaults.ENTRIES["handover.overlap"].value,
      ), "the context without the part and another occurrence read the entry");

    function refused(
      title: string,
      overrides: readonly IAutoMovieMotionHumanDefault.IOverride[],
      axis: string,
    ): void {
      let found: IAutoMovieMotionHumanRefusal | null = null;
      try {
        AutoMovieMotionHumanDefaults.override(motionActionContext(body, {}), {
          overrides,
        });
      } catch (error: unknown) {
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        found = error;
      }
      assert.ok(found !== null &&
          found.kind === "parameter" &&
          found.axis === axis &&
          found.fix.split(/[.!?](\s|$)/).filter((s) => s.trim() !== "").length ===
            1, title);
    }
    refused(
      "an empty citation is refused",
      [{ key: "grip.open", value: 0.3, citation: " " }],
      "overrides[0].citation",
    );
    refused(
      "a key given twice is refused",
      [
        { key: "grip.open", value: 0.3, citation: "a" },
        { key: "grip.open", value: 0.4, citation: "b" },
      ],
      "overrides[1].key",
    );
  });
});
