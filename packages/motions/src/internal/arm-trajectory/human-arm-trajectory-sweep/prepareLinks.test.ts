import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, type AutoMovieCorePhysicsGjkTypes } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import type { IPlacedHumanArmColliders } from "../../arm-shape/IPlacedHumanArmColliders";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import type { ISwept } from "./ISwept";
import { prepareLinks } from "./prepareLinks";

test("a swivel verdict stops at the first violation beyond tolerance while a repair reads every chord", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(motionHumanBody("m-average"), "right");
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = {
    ...fixture.frame(setup, 0, [0, 0]),
    shapes: [1 / 2048, 1 / 64, 1 / 32].map(
      (radius: number): IAutoMovieMotionHumanArmGeometry.IShape => ({
        part: 0, bone: "head", centre: fixture.point(0), radius,
        pose: { position: fixture.point(0), rotation: identity },
        shape: fixture.sphere(radius),
      }),
    ),
  };
  const context: Parameters<typeof prepareLinks>[0] =
    fixture.context([setup], [[frame, frame]], [0, 1], false);
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] =
    [-1 / 8, 1 / 8].map((x: number): IAutoMovieMotionHumanArmGeometry.IPlaced => {
      const wrist: IAutoMovieVector3 = fixture.point(x);
      return {
        wrist, shoulder: wrist, elbow: wrist, hand: identity, upper: identity, lower: identity,
        probes: Array.from({ length: HUMAN_ARM_SURFACE_PROBE + 2 },
          (): [IAutoMovieVector3, number] => [wrist, 0]),
      };
    });
  const all: ISwept[] = prepareLinks(context, 0)(0, [1])(placed);
  assert.deepEqual(all.map((hit: ISwept): number => hit.shape), [0, 1, 2]);
  const threshold: number = 1000 / 2048;
  const first: ISwept[] = prepareLinks(context, 0, [0, 1], threshold)(0, [1])(placed);
  assert.deepEqual(first, [all[1]]);
  assert.deepEqual(prepareLinks(context, 0, [0, 1], 1000 / 32)(0, [1])(placed), []);
});

test("shares carried vertices across casts and travel bounds only within the same arm trial", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(motionHumanBody("m-average"), "right");
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const radius: number = 1 / 64;
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] =
    [-1 / 4, -1 / 8, 1 / 8, 1 / 4].map((x: number): IAutoMovieMotionHumanArmGeometry.IFrame => ({
      ...fixture.frame(setup, 0, [0], radius),
      shapes: [{
        part: 0, bone: "head", centre: fixture.point(x), radius,
        pose: { position: fixture.point(x), rotation: identity },
        shape: fixture.sphere(radius),
      }],
    }));
  const context: Parameters<typeof prepareLinks>[0] =
    fixture.context([setup], [frames], [0, 1 / 8, 3 / 8, 1 / 2], false);
  const sweep: ReturnType<ReturnType<typeof prepareLinks>> = prepareLinks(context, 0)(0, [1, 2, 3]);
  // Each stationary wrist is crossed by the moving sphere on exactly one
  // step, strictly between its ends. Revisit the first placement last.
  for (const [x, step] of [[0, 1], [3 / 16, 2], [-3 / 16, 0], [0, 1]] as const) {
    const wrist: IAutoMovieVector3 = fixture.point(x);
    const arm: IAutoMovieMotionHumanArmGeometry.IPlaced = {
      wrist, shoulder: wrist, elbow: wrist, hand: identity, upper: identity, lower: identity,
      probes: Array.from({ length: HUMAN_ARM_SURFACE_PROBE + 1 },
        (): [IAutoMovieVector3, number] => [wrist, 0]),
    };
    const reads: number[] = [0, 0, 0, 0];
    const hits: ISwept[] = sweep(frames.map(() => arm), (at: number): IPlacedHumanArmColliders => ({
      shapes: [],
      solid: (): AutoMovieCorePhysicsGjkTypes.ISolid => {
        const points: IAutoMovieVector3[] = [wrist];
        Object.defineProperty(points, 0, {
          get(): IAutoMovieVector3 {
            reads[at] = reads[at]! + 1;
            return wrist;
          },
        });
        return { points, radius };
      },
      distance: (): never => { throw new Error("unexpected distance query"); },
    }));
    assert.equal(hits.length, 1);
    assert.equal(hits[0]!.from, step);
    assert.equal(hits[0]!.other, step + 1);
    assert.ok(nclose(hits[0]!.clear, -radius, 1e-12));
    assert.deepEqual(reads, [1, 1, 1, 1]);
  }
});
