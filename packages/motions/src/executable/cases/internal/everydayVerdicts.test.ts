import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { FamilyCaseKit } from "../FamilyCaseKit";
import { everydayVerdicts } from "./everydayVerdicts";

function performance(body: FamilyCaseKit.IBody): IAutoMovieMotionHumanPerformance.IView {
  return FamilyCaseKit.perform(
    "gesture",
    [{ subject: "a", body: body.body }],
    AutoMovieMotionHumanChain.subject("a").play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      params: { kind: "nod" },
    }).node,
  );
}

test("measures both elbows from one read per frame without bridging the stroke", (): void => {
  const reads: number[] = [];
  function bonesOf(t: number): IAutoMovieResolvedBones {
    const frame: number = Math.round(t * 24);
    reads.push(frame);
    const bones: IAutoMovieResolvedBone[] = [];
    for (const side of ["left", "right"] as const) {
      const bone: "leftLowerArm" | "rightLowerArm" = `${side}LowerArm`;
      const x: number = side === "left" ? Math.min(frame, 2) : Math.max(frame - 4, 0) * 3;
      bones[AutoMovieCoreBoneIndex[bone]] = {
        bone,
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldPosition: { x: x + (frame >= 4 ? 100 : 0), y: 0, z: 0 },
      };
    }
    return bones;
  }
  const travel: ReturnType<typeof everydayVerdicts.elbowTravel> =
    everydayVerdicts.elbowTravel(bonesOf, 2 / 24, 4 / 24, 6 / 24);
  assert.equal(travel.left, 1);
  assert.equal(travel.right, 3);
  assert.deepEqual(reads, [0, 1, 2, 4, 5, 6]);
  reads.length = 0;
  everydayVerdicts.elbowTravel(bonesOf, 0, 1, 1 + 1 / 48);
  assert.deepEqual(reads, []);
});

test("shares the middle pose between the foot hull and centre of mass", (): void => {
  const body: FamilyCaseKit.IBody = FamilyCaseKit.body("m-average");
  const view: IAutoMovieMotionHumanPerformance.IView = performance(body);
  const resolve: ReturnType<typeof view.bones> = view.bones("a");
  const reads: number[] = [];
  const counted: IAutoMovieMotionHumanPerformance.IView = {
    ...view,
    bones: (): typeof resolve => (t: number): IAutoMovieResolvedBones => {
      reads.push(t);
      return resolve(t);
    },
  };
  const margin: (t: number) => number = everydayVerdicts.prepareStability(counted, "a", body.body);
  const t: number = view.end / 2;
  assert.ok(margin(t) > 0);
  assert.equal(reads.length, 3);
  assert.equal(new Set(reads).size, 3);
  for (const time of [t - 1 / 240, t, t + 1 / 240]) assert.ok(reads.includes(time));
});
