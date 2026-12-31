import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { reportPlayed } from "../staging-playing/reportPlayed";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

const OPEN = { type: "open" } as const;

// Two level hinges of half a metre hold a thing by its middle, draw it back and throw it on.
test("an arm lets a thing go with the speeds that are stated of it", (): void => {
  const passes = bindPasses();
  const wanted = { linear: { x: 0, y: 0.5, z: 1.5 }, angular: { x: 0, y: 90, z: 0 } };
  const load = createBlockRig({ id: "load", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: 0.2, sites: [] });
  const open = { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
  const played = compileStagingMotion({
    passes, continues: null, rig: () => assert.fail("inline rig"),
    staging: {
      ...TRIAL_SETTING, id: "throw", gravity: { x: 0, y: -9.80665, z: 0 }, end: atMoment("end"),
      bodies: [
        placeBody("arm", createReachRig("arm", ["x", "x"], 0.5, 0), {
          values: [{ of: "h0", axis: "turn", value: -40 }, { of: "h1", axis: "turn", value: 80 }],
        }, true),
        placeBody("load", load, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: Math.cos(40 * Math.PI / 180) } } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("turn", 0.5), momentAt("release", 0.9), momentAt("end", 1.3),
        {
          type: "relation", id: "carry", meet: "frames", during: spanOf(atMoment("begin"), atMoment("release")),
          a: onBody("arm", "tip"), b: onBody("load"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        },
        goalOnPlace("back", atMoment("turn"), onBody("load"), { x: 0, y: 0.05, z: 0.5 }),
        goalOnPlace("leaves", atMoment("release"), onBody("load"), { x: 0, y: 0.05, z: 0.65 }),
        {
          type: "goal", id: "leavesWith", when: { type: "moment", at: atMoment("release") },
          aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("load"), hold: open, velocity: wanted, speedTolerance: 0.1, turnTolerance: 10 },
        },
      ],
    },
  });
  if (!played.success) assert.fail(JSON.stringify(played.errors));
  const { findings } = reportPlayed(passes, played.value);
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: played.value.motion });
  assert.ok(player.success);
  for (const side of ["left", "right"] as const) {
    const [, thing] = player.value.read({ second: 0.9, side, rates: true }).bodies;
    assert.ok(thing?.type === "present" && thing.velocities);
    const [x, y, z, wx, wy, wz] = thing.velocities;
    const facts = JSON.stringify({ side, thing: [...thing.velocities], findings: findings.map(({ reason }) => reason) });
    assert.ok(AutoMovieGeometryVector3.distance({ x: x!, y: y!, z: z! }, wanted.linear) <= 0.1, facts);
    assert.ok(AutoMovieGeometryVector3.distance({ x: wx!, y: wy!, z: wz! }, wanted.angular) <= 10, facts);
  }
});
