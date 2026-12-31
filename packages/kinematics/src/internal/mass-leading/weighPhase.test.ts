import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import type { IPasses } from "../leg-solving/IPasses";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";

test.each([[-1, 0], [1, 0], [-1, 9.81], [1, 9.81]] as const)("a body spinning %d turns each second in free flight under %f m/s² has no turning to bear", (turns, fall) => {
  const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "spin", gravity: { x: 0, y: -fall, z: 0 }, end: atMoment("end"),
    bodies: [placeBody("box", box, {
      place: { ...TRIAL_ORIGIN, position: { x: 0, y: 10, z: 0 } },
      velocity: { linear: { x: 0.5, y: 0, z: 0 }, angular: { x: 0, y: 360 * turns, z: 0 } },
    })],
    statements: [momentAt("begin", 0), momentAt("end", 1.25)],
  };
  const base = bindPasses();
  const inners: unknown[] = [];
  const passes: IPasses = {
    ...base,
    moveMass: (unit, props) => {
      for (const { phases } of props.groups) for (const { inner } of phases) inners.push(inner);
      return base.moveMass(unit, props);
    },
  };
  const result = AutoMovieKinematicsStagingPlaying.play({
    staging, before: null, passes, continues: null, rig: () => assert.fail("Inline rigs only"),
  });
  const { motion, findings } = acceptStaged(result);
  assert.deepEqual([findings, result.warnings ?? []], [[], []]);
  assert.ok(inners.length > 0);
  assert.ok(inners.every((inner) => inner === null));
  const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  for (const second of [0.25, 0.6, 1]) {
    const [body] = reader.read({ second, rates: true }).bodies;
    assert.ok(body?.type === "present" && body.velocities);
    near(body.velocities[0]!, 0.5, 1e-6, "way");
    near(body.velocities[1]!, -fall * second, 1e-6, "fall");
    near(body.velocities[4]!, 360 * turns, 0.5, "spin");
  }
});
