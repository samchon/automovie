import type { IAutoMovieFrameReference, IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { findHeldSources } from "./findHeldSources";

/** From which second each other one goes on while the tip of an arm stays on a frame from 1 s to 3 s, solved for 2 s. */
const sourcesOn = (a: IAutoMovieFrameReference): readonly (readonly [second: number, from: number])[] => withTimed({
  ...TRIAL_SETTING, id: "stays", end: atMoment("end"),
  bodies: ["arm", "other"].map((id) => placeBody(id, createReachRig(id, ["x", "x"], 1, 0), {}, true)),
  statements: [
    momentAt("begin", 0), momentAt("from", 1), momentAt("to", 3), momentAt("end", 4),
    meetAt("holds", spanOf(atMoment("from"), atMoment("to")), a, onBody("arm", "tip")),
  ],
}, (timed) => {
  const span: Pick<IAutoMovieResolvedSpan, "seconds" | "statements" | "unknowns"> = {
    seconds: Float64Array.of(0, 1, 2, 3, 4), statements: Int32Array.of(4),
    unknowns: [0, 1].map((body) => ({ body, root: false, coordinates: Int32Array.of(0, 1) })),
  };
  return Array.from(findHeldSources(timed, span, new Set([2])), ([second, { from }]) => [second, from] as const);
});

test("the seconds of a hold between two bodies that may move go on from the solved one", (): void => {
  assert.deepEqual(sourcesOn(onBody("other", "tip")), [[3, 2], [1, 2]]);
});

test("a hold on a place that is given has no start but the movement", (): void => {
  assert.deepEqual(sourcesOn(TRIAL_WORLD), []);
  // The own tip as it was at the begin stands still, although the arm that it is read from moves.
  assert.deepEqual(sourcesOn({ type: "held", frame: onBody("arm", "tip"), at: atMoment("begin") }), []);
});
