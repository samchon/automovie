import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGlanceDraws } from "./prepareGlanceDraws";

const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(AutoMovieEngineRandom.deriveSeed("glance-draws"));
const turn = { speaker: "a", start: 0, end: 1 };

test("draws an unanchored turn from the shared clock, one draw taken per glance step", () => {
  const draws = prepareGlanceDraws(random, "a", turn);
  assert.equal(draws.taken, 1);
  assert.equal(draws.duration(7, 3), random.float(3));
  assert.equal(draws.direction(0, 3), random.float(3));
  assert.equal(draws.side(5, 4), random.float(4));
});

test("draws an anchored turn from its own named streams by glance index, taking nothing shared", () => {
  const draws = prepareGlanceDraws(random, "a", { ...turn, anchor: "reply" });
  const stream: IAutoMovieRandom = random.stream("conversation.gaze", "a", "reply");
  assert.equal(draws.taken, 0);
  assert.equal(draws.duration(2, 99), stream.stream("duration").float(2));
  assert.equal(draws.direction(2, 0), stream.stream("direction").float(2));
  assert.equal(draws.side(1, 0), stream.stream("side").float(1));
  // Another participant's anchored turn draws apart.
  assert.notEqual(prepareGlanceDraws(random, "b", { ...turn, anchor: "reply" }).duration(2, 0), draws.duration(2, 0));
});
