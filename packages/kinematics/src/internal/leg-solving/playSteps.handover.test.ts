import assert from "node:assert/strict";
import { test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { linkFrame } from "../staging-reporting/linkFrame";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import { playMovement } from "./playMovement";
import { playSteps } from "./playSteps";

test("a first solve sees the same handover as a replay before the first target", () => {
  const rig = createBlockRig({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
  const x = TRIAL_SETTING.tolerance.distance / 2;
  withTimed({
    ...TRIAL_SETTING, id: "handover", end: atMoment("end"),
    bodies: [
      placeBody("pad", rig, {}, true),
      placeBody("load", rig, { place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("catch", 1), momentAt("end", 2),
      {
        type: "relation", id: "hold", meet: "frames", lead: 1,
        a: onBody("pad"), b: onBody("load"), during: spanOf(atMoment("catch"), atMoment("end")),
      },
    ],
  }, (timed) => {
    const starts: IMovement[] = [];
    const played = playSteps(timed, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null, {
      open: () => ({ moment: 0, bodies: new Set([0, 1]), state: null, finished: null, loose: [] }),
      ends: ({ movement }) => {
        starts.push(movement);
        return 2;
      },
    });
    assert.equal(played.type, "played");
    const fresh = starts[0]!;
    const repeated = playMovement(timed, fresh);
    assert.ok(repeated.success);
    for (const second of [1, 1.25, 1.5, 1.75, 2])
      for (const side of ["left", "right"] as const) {
        if (second === 2 && side === "right") continue;
        const read = (pieces: IMovement["pieces"]) => {
          const result = frameMotion(timed, pieces, [linkFrame(1, 0)], second, side);
          assert.ok(result.success);
          return result.value[0]!;
        };
        const first = read(fresh.pieces);
        assert.deepEqual(first, read(repeated.value.pieces));
        if (second === 1) assert.equal(first.at.position.x, x);
        if (second === 2) assert.ok(Math.abs(first.at.position.x) < Number.EPSILON);
      }
  });
});
