import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { readStaged } from "../test/readStaged";
import { stageCord } from "../test/stageCord";
import { momentAt } from "../test/trial/momentAt";
import { timeStaging } from "../test/trial/timeStaging";

test("loose dynamics grouping and simulates requests are excluded in pure kinematics", (): void => {
  const staging = stageCord([momentAt("start", 0), momentAt("end", 1)]);
  const rejected = readStaged({
    ...staging,
    bodies: staging.bodies.map((body) => (body.id === "line" ? { ...body, simulates: ["cord"] } : body)),
  });
  assert.equal(rejected.success, false);
  if (!rejected.success) assert.ok(rejected.errors.some((e) => e.kind === "unsupported"));

  const timed = timeStaging(staging);
  const by = AutoMovieKinematicsLooseStopping.moverOf(timed, { body: 0, link: -1, loose: 0 });
  assert.notEqual(by, "simulated");
});
