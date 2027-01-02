import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { stageCord } from "../test/stageCord";
import { momentAt } from "../test/trial/momentAt";
import { timeStaging } from "../test/trial/timeStaging";

test("moverOfLoose never selects physics simulation for loose parts", (): void => {
  const timed = timeStaging(stageCord([momentAt("start", 0), momentAt("end", 1)]));
  assert.notEqual(AutoMovieKinematicsLooseStopping.moverOf(timed, { body: 0, link: -1, loose: 0 }), "simulated");
});
