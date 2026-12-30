import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { prepareMovementGround } from "./prepareMovementGround";
import { prepareReader } from "./prepareReader";

test("a staged pickup starts clearance on the right even when the set is drawn outside the motion", () => {
  const box = createBlockRig({ id: "panel", half: { x: 1, y: 0.5, z: 0.1 }, mass: 800, sites: [] });
  const { motion } = playStated({
    end: 2, statements: [], bodies: [
      { id: "panel", rig: box, place: [[0, 1.5], 0, 0] },
      { id: "probe", rig: box, place: [3, 0, 0] },
    ],
  });
  for (const pickup of [1, 1.5, 1]) {
    const { staging, schedule } = timeStaging({
      ...TRIAL_SETTING, id: "release", clearance: { margin: 0.01 }, end: atMoment("end"),
      bodies: [
        { ...placeBody("panel", box), replaces: { path: ["wall", "panel"], iterations: [], from: atMoment("take") } },
        placeBody("probe", box),
      ],
      statements: [momentAt("take", pickup), momentAt("end", 2)],
    });
    const movement = {
      staging, schedule, pieces: viewPieces(staging, motion),
      prepared: acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
    };
    const ground = prepareMovementGround(movement);
    const reader = prepareReader({ ...movement, ground }) as AutoMovieKinematicsClearanceMeasuring.IReader;
    const members = (second: number) => ground.pairs.during(second, []).units.map(({ body }) => body);
    const sample = (side: "left" | "right") => reader.at({ second: pickup, side, named: [] }).pairs.length;
    assert.deepEqual([members(pickup), members(pickup - 0.01), members(pickup + 0.01)], [[0, 1], [1], [0, 1]]);
    assert.deepEqual([sample("right"), sample("left"), sample("right")], [1, 0, 1]);
  }
});
