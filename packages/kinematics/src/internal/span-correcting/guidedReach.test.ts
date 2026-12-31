import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { playSteps } from "../leg-solving/playSteps";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

test.each([0.4, 0.5].flatMap((duration) => [false, true].flatMap((loaded) =>
  [false, true].map((turning) => ({ duration, loaded, turning })),
)))("a two-link reach returns along its guide over $duration seconds with follower $loaded and swivel $turning", ({ duration, loaded, turning }) => {
  const freedom = { speed: 720, acceleration: 7200 };
  const arm = drawChain("arm", [
    ...(turning ? [{ length: 0, direction: { x: 0, y: 1, z: 0 }, freedom }] : []),
    { length: 0.6, freedom: { ...freedom, range: { least: -10, most: 150 }, rest: 50 } },
    { length: 0.6, freedom: { ...freedom, range: { least: 5, most: 160 }, rest: 80 } },
  ]);
  const tip = onBody("arm", "tip");
  const open = { type: "open" } as const;
  const end = 1.3 + duration;
  const firstJoint = turning ? 1 : 0;
  const base = turning ? 0.6 : 0;
  const load = createBlockRig({
    id: "weight", mass: 0.1, half: { x: 0.01, y: 0.01, z: 0.01 },
    sites: [{ id: "pin", frame: TRIAL_ORIGIN }],
  });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "guide", tolerance: { distance: 0.001, time: 0.001, angle: 0.5 },
    end: atMoment("end"),
    bodies: [
      placeBody("arm", arm, {
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: base, z: 0 } },
        values: [{ of: "joint-" + (firstJoint + 1), value: -5 }, { of: "joint-" + (firstJoint + 2), value: 140 }],
      }, true),
      placeBody("load", { ...load, sites: load.sites!.map((site) => ({ ...site, pull: 10 })) }, {
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.6 } },
      }, !loaded),
    ],
    statements: [
      momentAt("start", 0), momentAt("entry", 0.6), momentAt("out", 1.1),
      momentAt("back", 1.3), momentAt("finish", end), momentAt("end", 2),
      {
        type: "relation", id: "rail", during: spanOf(atMoment("entry"), atMoment("finish")),
        a: TRIAL_WORLD, b: tip, meet: "frames",
        begin: { over: 0, approach: { from: atMoment("start") } },
        hold: { y: { type: "held", value: base + 0.2 }, z: open, turnX: open, turnY: open, turnZ: open },
      },
      {
        type: "goal", id: "depth", when: { type: "moment", at: atMoment("entry") },
        approach: { from: atMoment("start") },
        aim: { type: "frame", in: TRIAL_WORLD, frame: tip,
          hold: { x: open, y: open, z: { type: "held", value: 0.5 }, turnX: open, turnY: open, turnZ: open } },
      },
      ...(loaded ? [{
        type: "relation", id: "rest", during: spanOf(atMoment("start"), atMoment("entry")),
        a: TRIAL_WORLD, b: onBody("load", "pin"), meet: "frames", lead: 1, hold: { z: { type: "held", value: 0.6 } },
      }, {
        type: "relation", id: "track", during: spanOf(atMoment("entry"), atMoment("out")),
        a: TRIAL_WORLD, b: onBody("load", "pin"), meet: "frames", lead: 1, hold: { z: open },
      }, {
        type: "coupling", id: "push", during: spanOf(atMoment("entry"), atMoment("out")),
        tie: {
          type: "table", leader: { type: "direction", relation: "rail", direction: "z" },
          follower: { type: "direction", relation: "track", direction: "z" },
          rows: [{ leader: 0.56, follower: 0.6 }, { leader: 0.8, follower: 0.84 }],
        },
      }, {
        type: "relation", id: "wait", during: spanOf(atMoment("out"), atMoment("finish")),
        a: TRIAL_WORLD, b: onBody("load", "pin"), meet: "frames", lead: 1, hold: { z: { type: "held", value: 0.84 } },
      }] as const : []),
      { ...goalOnPlace("far", atMoment("out"), tip, { x: 0, y: base + 0.2, z: 0.8 }),
        when: spanOf(atMoment("out"), atMoment("back")), approach: { from: atMoment("entry") } },
      { ...goalOnPlace("home", atMoment("finish"), tip, { x: 0, y: base + 0.2, z: 0.5 }),
        approach: { from: atMoment("back") } },
    ],
  });
  // Once the rail is met, a later solve for the load must not undo it.
  const rail = timed.staging.statements.findIndex(({ statement }) => statement.id === "rail");
  assert.ok(rail >= 0);
  const missed: number[] = [];
  const played = playSteps({ ...timed, passes: { ...timed.passes, checkBase(unit, props) {
    const result = timed.passes.checkBase(unit, props);
    if (result.success)
      missed.push(result.value.violations.filter(({ statement }) => statement === rail).length);
    return result;
  } } }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  const [a, b] = played.movement.pieces[0]!.coordinates.slice(firstJoint);
  assert.ok(a && b);
  const details = () => JSON.stringify({
    missed, knots: [...a.times],
    errors: played.checked.violations.map(({ of, worst, remains }) => [of, worst, remains]),
    // The load's depth at its root knots shows where it left its guide.
    load: played.movement.pieces.filter(({ body }) => body === 1).map(({ place }) =>
      place && [...place.times].map((t) => [t, evaluateStagedCurve(place, t)[2]])),
  });
  assert.ok(missed[0]! > 0 && missed.includes(0), details());
  assert.ok(missed.slice(missed.indexOf(0)).every((count) => count === 0), details());
  assert.equal(played.checked.violations.length, 0, details());
  for (let i = 0; i <= 128; ++i) {
    const t = 0.6 + (end - 0.6) * i / 128;
    const first = AutoMovieGeometryMath.radians(evaluateStagedCurve(a, t)[0]!);
    const last = first + AutoMovieGeometryMath.radians(evaluateStagedCurve(b, t)[0]!);
    const height = 0.6 * (AutoMovieGeometryMath.cos(first) + AutoMovieGeometryMath.cos(last));
    assert.ok(Math.abs(height - 0.2) <= 0.001, JSON.stringify({ t, height }) + details());
    if (loaded && t <= 1.1) {
      const depth = 0.6 * (AutoMovieGeometryMath.sin(first) + AutoMovieGeometryMath.sin(last));
      const loadDepth = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, bodies: [1],
        pieces: played.movement.pieces, second: t, side: "right",
      })).bodies[0]!.root.position.z;
      const expected = Math.max(0.6, Math.min(0.84, depth + 0.04));
      assert.ok(Math.abs(loadDepth - expected) <= 0.001, JSON.stringify({ t, depth, expected, loadDepth }) + details());
    }
  }
});
