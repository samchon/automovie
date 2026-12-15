import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import { prepareEquineBodyPose } from "../equine-body-placement/prepareEquineBodyPose";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { prepareBlendEquineLibertyRows } from "./prepareBlendEquineLibertyRows";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("prepareBlendEquineLibertyRows", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "bare" }, 39));
  const body = requireArchetypeFixture(prepareEquineBodyPose(horse));
  const nowhere: IAutoMovieVector3 = { x: Number.NaN, y: Number.NaN, z: Number.NaN };
  const anchors = {
    leftFore: body.chains.leftFore[4] ?? nowhere,
    rightFore: body.chains.rightFore[4] ?? nowhere,
    leftHind: body.chains.leftHind[4] ?? nowhere,
    rightHind: body.chains.rightHind[4] ?? nowhere,
  };
  const start: IEquineStanceRowsState = {
    trunk: { rotation: AutoMovieCoreQuaternion.identity(), translation: { x: 0, y: 0, z: 0 } },
    anchors,
  };
  const trunk = (share: number): AutoMovieArchetypeFrame.IMotion => ({
    rotation: AutoMovieCoreQuaternion.identity(),
    translation: { x: 0, y: -share, z: 0 },
  });
  const stepped: IAutoMovieVector3 = AutoMovieCoreVector3.add(anchors.leftHind, { x: 0, y: 0, z: 0.2 });
  const tipped: IAutoMovieVector3 = { x: 0, y: -1, z: 1 };
  const target: Record<"leftFore" | "rightFore" | "leftHind" | "rightHind", EquineBodyPoseLimb> = {
    leftFore: { kind: "folded", chain: body.chains.leftFore, turns: [10, 20, 30, 40] },
    rightFore: { kind: "placed", anchor: anchors.rightFore, fold: 0 },
    leftHind: { kind: "placed", anchor: stepped, fold: 30, direction: tipped },
    rightHind: { kind: "placed", anchor: anchors.rightHind, fold: 0 },
  };
  const blend = prepareBlendEquineLibertyRows(body, start, trunk, target, 12);
  /** The minimum-jerk share. */
  const eased = (u: number): number => 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;

  test("starts on the start: trunk, untucked limbs and hanging tail", (): void => {
    const pose = blend(0);
    assert.deepEqual(pose.trunk, trunk(0));
    assert.equal(pose.tail, 0);
    const folded = pose.limbs.leftFore;
    assert.ok(folded.kind === "folded");
    assert.deepEqual(folded.turns, [0, 0, 0, 0]);
    const placed = pose.limbs.leftHind;
    assert.ok(placed.kind === "placed");
    assert.ok(AutoMovieCoreVector3.distance(placed.anchor, anchors.leftHind) <= 1e-12);
    assert.equal(placed.fold, 0);
  });

  test("keeps an unmoved hoof planted on its anchor at zero fold", (): void => {
    for (const share of [0, 0.3, 1]) {
      const limb = blend(share).limbs.rightFore;
      assert.ok(limb.kind === "placed");
      assert.deepEqual(limb.anchor, anchors.rightFore);
      assert.equal(limb.fold, 0);
    }
  });

  test("eases the trunk and the tail by the minimum-jerk share", (): void => {
    for (const share of [0.2, 0.5, 0.8]) {
      const pose = blend(share);
      assert.ok(Math.abs(pose.trunk.translation.y + eased(share)) <= 1e-12);
      assert.ok(Math.abs((pose.tail ?? Number.NaN) - 12 * eased(share)) <= 1e-12);
    }
  });

  test("tucks a folded limb by twice the share", (): void => {
    const quarter = blend(0.25).limbs.leftFore;
    assert.ok(quarter.kind === "folded");
    const s: number = eased(0.5);
    assert.deepEqual(quarter.turns, [10 * s, 20 * s, 30 * s, 40 * s]);
    const half = blend(0.5).limbs.leftFore;
    assert.ok(half.kind === "folded");
    assert.deepEqual(half.turns, [10, 20, 30, 40]);
  });

  test("swings a stepping hoof on a lifted arc onto its goal", (): void => {
    const mid = blend(0.5).limbs.leftHind;
    assert.ok(mid.kind === "placed");
    const middle: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(anchors.leftHind, stepped)(0.5);
    assert.ok(AutoMovieCoreVector3.distance(mid.anchor, { ...middle, y: middle.y + 0.05 }) <= 1e-12);
    assert.ok(Math.abs(mid.fold - 15) <= 1e-12);
    const end = blend(1).limbs.leftHind;
    assert.ok(end.kind === "placed");
    assert.ok(AutoMovieCoreVector3.distance(end.anchor, stepped) <= 1e-12);
    assert.equal(end.fold, 30);
    assert.ok(end.direction !== undefined);
    // The terminal bar turned onto the goal's direction, its length kept.
    const flat: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(body.chains.leftHind[4] ?? nowhere, body.chains.leftHind[3] ?? nowhere);
    assert.ok(Math.abs(AutoMovieCoreVector3.length(end.direction) - AutoMovieCoreVector3.length(flat)) <= 1e-9);
    assert.ok(AutoMovieCoreVector3.distance(AutoMovieCoreVector3.normalize(end.direction), AutoMovieCoreVector3.normalize(tipped)) <= 1e-9);
  });

  test("clamps shares outside the blend", (): void => {
    assert.deepEqual(blend(-1).trunk, trunk(0));
    assert.deepEqual(blend(2).trunk, trunk(1));
  });

  // Work-count guard: the rest chains, the start anchors and the goals are
  // read only while preparing, and the chains only for a hoof that steps.
  test("reads chains only for stepping hooves at preparation and no input while sampling interleaved blends", (): void => {
    const LIMBS = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;
    type Limb = (typeof LIMBS)[number];
    const goals: readonly Record<Limb, EquineBodyPoseLimb>[] = [
      // Nothing steps: one tucked fore and three planted hooves.
      { ...target, leftHind: { kind: "placed", anchor: anchors.leftHind, fold: 0 } },
      target,
      {
        ...target,
        rightFore: { kind: "placed", anchor: AutoMovieCoreVector3.add(anchors.rightFore, { x: 0, y: 0, z: 0.15 }), fold: 20 },
        rightHind: { kind: "placed", anchor: AutoMovieCoreVector3.add(anchors.rightHind, { x: 0.05, y: 0, z: 0.1 }), fold: 10 },
      },
    ];
    const stepping = (goal: Record<Limb, EquineBodyPoseLimb>): Limb[] =>
      LIMBS.filter((limb: Limb): boolean => {
        const at: EquineBodyPoseLimb = goal[limb];
        return at.kind === "placed" && AutoMovieCoreVector3.distance(at.anchor, anchors[limb]) !== 0;
      });
    const reads = { chains: 0, anchors: 0, goals: 0 };
    const prepared = goals.map((goal: Record<Limb, EquineBodyPoseLimb>) => {
      const before: number = reads.chains;
      const counted = { ...body, get chains(): typeof body.chains {
        ++reads.chains;
        return body.chains;
      } };
      const from: IEquineStanceRowsState = { trunk: start.trunk, get anchors(): IEquineStanceRowsState["anchors"] {
        ++reads.anchors;
        return anchors;
      } };
      const view = {} as Record<Limb, EquineBodyPoseLimb>;
      for (const limb of LIMBS)
        Object.defineProperty(view, limb, { enumerable: true, get: (): EquineBodyPoseLimb => {
          ++reads.goals;
          return goal[limb];
        } });
      const read = prepareBlendEquineLibertyRows(counted, from, trunk, view, 12);
      // Two rest points fix a stepping hoof's terminal bar.
      assert.ok(reads.chains - before <= 2 * stepping(goal).length);
      return { goal, read };
    });
    assert.deepEqual(goals.map(stepping).map((limbs: Limb[]): number => limbs.length), [0, 1, 3]);
    const settled = { ...reads };
    const planted = prepared.map(({ read }) => read(0).limbs);

    const shares: readonly number[] = [0.5, 0, 0.9, 0.25, 1, 0.7, 1.4, -0.2];
    const order: readonly number[] = [...shares, ...[...shares].reverse(), 0.25, 0.9, 0.5];
    for (const share of order)
      for (let at: number = prepared.length - 1; at >= 0; --at) {
        const { goal, read } = prepared[at]!;
        const pose = read(share);
        const s: number = eased(Math.max(0, Math.min(1, share)));
        assert.ok(Math.abs(pose.trunk.translation.y + s) <= 1e-12 && Math.abs((pose.tail ?? Number.NaN) - 12 * s) <= 1e-12);
        for (const limb of LIMBS) {
          const want: EquineBodyPoseLimb = goal[limb];
          const got: EquineBodyPoseLimb = pose.limbs[limb];
          if (want.kind === "folded") {
            assert.ok(got.kind === "folded");
            const tuck: number = eased(Math.max(0, Math.min(1, 2 * share)));
            for (let joint: number = 0; joint < 4; ++joint)
              assert.ok(Math.abs(got.turns[joint]! - want.turns[joint]! * tuck) <= 1e-12, `${limb} ${share}`);
          } else if (!stepping(goal).includes(limb)) {
            // A hoof that stays returns its prepared stance unchanged.
            assert.equal(got, planted[at]![limb]);
          } else {
            assert.ok(got.kind === "placed");
            const line: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(anchors[limb], want.anchor)(s);
            const arc: IAutoMovieVector3 = { ...line, y: line.y + 0.05 * Math.sin(Math.PI * s) };
            assert.ok(AutoMovieCoreVector3.distance(got.anchor, arc) <= 1e-12, `${limb} ${share}`);
            assert.ok(Math.abs(got.fold - want.fold * s) <= 1e-12, `${limb} ${share}`);
          }
        }
      }
    assert.deepEqual(reads, settled);
  });
});
