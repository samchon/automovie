import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { HUMAN_JAW_LAW } from "./HUMAN_JAW_LAW";
import type { IHumanJawLaw } from "./IHumanJawLaw";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";

/** A lower central incisor whose edge stands at `edge`, 9 mm above its neck. */
function central(
  edge: readonly [number, number],
  side: 1 | -1,
): IAutoMovieHumanToothPlacement {
  return {
    name: `lower.${side > 0 ? "right" : "left"}.central`,
    crown: {
      name: "central",
      width: 5.4,
      depth: 5.7,
      height: 9,
      neck: 3.5,
      kind: "incisor",
    },
    jaw: "lower",
    neck: [edge[0], edge[1] - 9, side * 2.7],
    axis: [0, 1, 0],
    along: [0, 0, side],
    out: [1, 0, 0],
  };
}

/** A head whose eyes' midpoint and incisors' edge stand at the given places, mm. */
function head(
  eye: readonly [number, number],
  incisor: readonly [number, number],
): IHumanJawRig {
  return deriveHumanJawRig([eye[0], eye[1], 31], {
    teeth: [central(incisor, 1), central(incisor, -1)],
  });
}

function close(
  actual: readonly number[],
  expected: readonly number[],
  tolerance: number,
  label: string,
): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(
      Math.abs(value - expected[k]!) <= tolerance,
      `${label}[${k}]: ${value} vs ${expected[k]}`,
    ),
  );
}

describe("deriveHumanJawRig", (): void => {
  const eye: [number, number] = [90, 1594];
  const incisor: [number, number] = [
    eye[0] + HUMAN_JAW_LAW.incisor[0],
    eye[1] + HUMAN_JAW_LAW.incisor[1],
  ];
  const rig: IHumanJawRig = head(eye, incisor);

  test("an observed pivot keeps the donor incisor motion in the residual", (): void => {
    const pivot: AutoMovieVector3Tuple = [0.01, 1.54, 0.003];
    const measured: IHumanJawRig = deriveHumanJawRig(
      eye, { teeth: [central(incisor, 1), central(incisor, -1)] }, HUMAN_JAW_LAW, pivot,
    );
    close(measured.pivot, pivot, 1e-12, "observed hinge in metres");
    for (const [i, channel] of measured.channels.entries())
      close(channel.incisorShift, rig.channels[i]!.incisorShift, 1e-12, channel.channel);
  });

  test("each slide is read once and an opening about the pivot leaves no residual", (): void => {
    let reads: number = 0;
    type Row = IHumanJawLaw["channels"][number];
    const channels: Row[] = HUMAN_JAW_LAW.channels.map(
      (row: Row): Row => ({
        ...row,
        get slide(): Row["slide"] {
          ++reads;
          return row.slide;
        },
      }),
    );
    const measured: IHumanJawRig = deriveHumanJawRig(
      eye,
      { teeth: [central(incisor, 1), central(incisor, -1)] },
      { ...HUMAN_JAW_LAW, channels },
    );
    assert.equal(reads, channels.length);
    close(measured.pivot, [
      (eye[0] + HUMAN_JAW_LAW.pivot[0]) / 1000,
      (eye[1] + HUMAN_JAW_LAW.pivot[1]) / 1000,
      0,
    ], 1e-12, "pivot in metres");
    const open: IHumanJawRig.IChannel = measured.channels.find(
      (c: IHumanJawRig.IChannel): boolean => c.channel === "jawOpen",
    )!;
    close(open.residual, [0, 0, 0], 1e-12, "fixed point residual");
  });

  test("splits each turn into the jaw's angles in the engine's order", (): void => {
    for (const channel of rig.channels) {
      const q: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
        humanSkeletonMathMultiply(
          humanSkeletonMathFromAxisAngle([1, 0, 0], channel.twist),
          humanSkeletonMathFromAxisAngle([0, -1, 0], channel.abduction),
        ),
        humanSkeletonMathFromAxisAngle([0, 0, -1], channel.flexion),
      );
      const sign: number =
        q[3] * channel.rotation[3] < 0 ? -1 : 1;
      close(
        q.map((x: number): number => sign * x),
        channel.rotation,
        1e-12,
        channel.channel,
      );
    }
  });


  test("scales slides and reach with the head and keeps its angles", (): void => {
    const big: IHumanJawRig = head(eye, [
      eye[0] + 2 * HUMAN_JAW_LAW.incisor[0],
      eye[1] + 2 * HUMAN_JAW_LAW.incisor[1],
    ]);
    assert.ok(Math.abs(big.reach - 2 * rig.reach) < 1e-12);
    big.channels.forEach((channel: IHumanJawRig.IChannel, i: number): void => {
      const small: IHumanJawRig.IChannel = rig.channels[i]!;
      close(
        [channel.flexion, channel.abduction, channel.twist],
        [small.flexion, small.abduction, small.twist],
        1e-9,
        channel.channel,
      );
      close(
        channel.residual,
        small.residual.map((x: number): number => 2 * x),
        1e-12,
        channel.channel,
      );
    });
  });

  test("a jaw whose incisors stand near its joint opens a quarter turn and says so", (): void => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const near: IHumanJawRig = deriveHumanJawRig(
      eye, { teeth: [central(incisor, 1), central(incisor, -1)] }, HUMAN_JAW_LAW,
      [(incisor[0] - 6) / 1000, (incisor[1] + 8) / 1000, 0], notes,
    );
    assert.ok(Math.abs(near.flexionLimit - 90) < 1e-9, `${near.flexionLimit}`);
    assert.equal(notes.length, 1);
    assert.match(notes[0]!.detail, /stand 10\.00 mm .* opens by 14\.14 mm/u);
  });

  test("mirrors jawRight's angles and lateral shift from jawLeft's", (): void => {
    const left: IHumanJawRig.IChannel = rig.channels.find(
      (c: IHumanJawRig.IChannel): boolean => c.channel === "jawLeft",
    )!;
    const right: IHumanJawRig.IChannel = rig.channels.find(
      (c: IHumanJawRig.IChannel): boolean => c.channel === "jawRight",
    )!;
    close(
      [right.flexion, right.abduction, right.twist],
      [left.flexion, -left.abduction, -left.twist],
      1e-9,
      "angles",
    );
    close(
      right.incisorShift,
      [left.incisorShift[0], left.incisorShift[1], -left.incisorShift[2]],
      1e-12,
      "incisor",
    );
    assert.ok(left.incisorShift[2] < 0, "jawLeft moves the chin to the left");
  });
});
