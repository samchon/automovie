import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { openOwnMoment } from "./openOwnMoment";
import { solveSecond } from "./solveSecond";

test("a renewed contact reads its own tip after the incoming hold places it", () => {
  const tip = onBody("arm", "tip");
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "renew", end: atMoment("end"),
    bodies: [
      placeBody("mark", createReachRig("mark", ["x"], 1, 0), {
        place: { ...TRIAL_ORIGIN, position: { x: 0.1, y: 0, z: 0 } },
      }, true),
      placeBody("arm", createReachRig("arm", ["x"], 1, 0)),
    ],
    statements: [
      momentAt("begin", 0), momentAt("seam", 1), momentAt("end", 2),
      {
        type: "relation", id: "before", meet: "frames",
        during: spanOf(atMoment("begin"), atMoment("seam")), a: onBody("mark", "tip"), b: tip,
      },
      {
        type: "relation", id: "after", meet: "frames",
        during: spanOf(atMoment("seam"), atMoment("end")),
        a: { type: "held", frame: tip, at: atMoment("seam") }, b: tip,
      },
    ],
  });
  const knot = acceptStaged(solveSecond(timed, {
    unit: "renew", pieces: acceptStaged(layBase(timed)).pieces, second: 1, solved: [],
    open: [{ body: 1, root: true, coordinates: new Int32Array() }], stated: () => false,
  }));
  const body = knot.pose.bodies.find((one) => one.body === 1)!;
  assert.ok(Math.abs(body.root.position.x - 0.1) <= TRIAL_SETTING.tolerance.distance);
  assert.ok(knot.parts.flatMap(({ answers }) => answers).every(({ outcome }) => outcome.type === "met"));
});

test("a held frame on another body still places the moving root at the holding instant", () => {
  for (const at of ["begin", "end"]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "held", end: atMoment("end"),
      bodies: [
        placeBody("mark", createReachRig("mark", ["x"], 1, 0), {
          place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } },
        }, true),
        placeBody("arm", createReachRig("arm", ["x"], 1, 0)),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          type: "goal", id: "reach", when: { type: "moment", at: atMoment("end") },
          aim: { type: "frame", in: { type: "held", frame: onBody("mark"), at: atMoment(at) }, frame: onBody("arm") },
        },
      ],
    });
    const opened = openOwnMoment({
      ...timed, seconds: timed.schedule.seconds, second: 1, active: Int32Array.of(2),
    });
    assert.deepEqual([...opened.active], [2]);
    const knot = acceptStaged(solveSecond(timed, {
      unit: "held", pieces: acceptStaged(layBase(timed)).pieces, second: 1, solved: [],
      open: [{ body: 1, root: true, coordinates: new Int32Array() }], stated: () => false,
    }));
    const x = knot.pose.bodies.find(({ body }) => body === 1)!.root.position.x;
    assert.ok(Math.abs(x - 1) <= TRIAL_SETTING.tolerance.distance, `${at}: ${x}`);
  }
});
