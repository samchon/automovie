import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { auditStanceMotion } from "../../test/motions/auditStanceMotion";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { measure } from "../auto-movie-motion-human-audit-tangle/measure";
import { preparePose } from "../auto-movie-motion-human-audit-tangle/preparePose";
import { prepareTravel } from "./prepareTravel";

test("a missing travel certificate cannot hide the end of a self-contact window", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const motion = auditStanceMotion(body, {
    contacts: [{
      kind: "lie",
      part: "rightHand",
      start: 0,
      end: 0.5,
      support: { kind: "person", subject: "a", region: "sternum" },
    }],
    pose: (pose) => pose.map((bone, i) =>
      bone !== undefined && i === AutoMovieCoreBoneIndex.rightHand
        ? { ...bone, worldPosition: pose[AutoMovieCoreBoneIndex.chest]!.worldPosition }
        : bone,
    ),
  });
  const result = measure(motion, "a", body, 8);
  assert.ok(result.success);
  const hit = result.value.pairs.find(({ a, b }) =>
    (a === "rightHand" && b === "chest") || (a === "chest" && b === "rightHand"),
  );
  assert.equal(hit?.time, 0.5);
});

test("a shared translation costs no joint motion but keeps a crossing hand", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base = auditStanceMotion(body, {
    shift: (t) => ({ x: 2 * t, y: 0, z: 0 }),
  });
  const at = base.bones("a");
  const place = prepareHumanColliderPlacement(body);
  const relative: Float64Array[] = [];
  const world = prepareTravel(body.tangle)([place(at(0)), place(at(1))], relative);
  // At this scale the common shift leaves only binary64 rounding.
  assert.equal(relative.length, 2);
  for (const [i, distance] of world[1]!.entries()) {
    assert.ok(distance > 1.99);
    assert.ok(relative[1]![i]! < 1e-12);
  }

  // Carry the hand into the chest and back out while the body translates.
  const motion: IAutoMovieMotionHumanAuditMotion = {
    ...base,
    bones: () => (t: number): IAutoMovieResolvedBones => {
      const pose = at(t);
      const chest = pose[AutoMovieCoreBoneIndex.chest]!.worldPosition;
      const amount: number = 1 - Math.abs(2 * t - 1);
      return pose.map((bone, i) => {
        if (bone === undefined || i !== AutoMovieCoreBoneIndex.rightHand) return bone;
        const p = bone.worldPosition;
        return {
          ...bone,
          worldPosition: {
            x: p.x + amount * (chest.x - p.x),
            y: p.y + amount * (chest.y - p.y),
            z: p.z + amount * (chest.z - p.z),
          },
        };
      });
    },
  };
  const dense = preparePose(body);
  const read = motion.bones("a");
  let depth: number = 0;
  let time: number = 0;
  for (let i: number = 0; i <= 8; ++i)
    for (const pair of dense(read(i / 8)))
      if (pair.depth > depth) {
        depth = pair.depth;
        time = i / 8;
      }
  assert.ok(depth > 0 && time > 0 && time < 1);
  const result = measure(motion, "a", body, 8);
  assert.ok(result.success);
  assert.equal(result.value.worst.value, depth);
  assert.equal(result.value.worst.time, time);
});
