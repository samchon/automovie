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
import { prepareReachableHumanArmShapes } from "../../arm-shape/prepareReachableHumanArmShapes";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { ISwept } from "./ISwept";
import { prepareLinks } from "./prepareLinks";

type Frame = IAutoMovieMotionHumanArmGeometry.IFrame;
type Arm = IAutoMovieMotionHumanArmGeometry.IPlaced;
type Context = Parameters<typeof prepareLinks>[0];

/** One hand probe, with an independently movable spherical obstacle. */
function trial(): {
  arm: (x: number, y?: number) => Arm;
  frame: (x: number, turn?: boolean, collider?: boolean, count?: number) => Frame;
  context: (frames: Frame[]) => Context;
} {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(motionHumanBody("m-average"), "right");
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  return {
    arm(x: number, y: number = 0): Arm {
      const wrist: IAutoMovieVector3 = { x, y, z: 0 };
      return {
        wrist, elbow: wrist, shoulder: wrist, upper: identity, lower: identity, hand: identity,
        probes: Array.from({ length: HUMAN_ARM_SURFACE_PROBE + 1 },
          (): [IAutoMovieVector3, number] => [wrist, 0]),
      };
    },
    frame(x: number, turn: boolean = false, collider: boolean = false, count: number = 1): Frame {
      const position: IAutoMovieVector3 = fixture.point(x);
      const rotation: IAutoMovieQuaternion = turn ? { x: 0, y: 1, z: 0, w: 0 } : identity;
      const radius: number = 1 / 64;
      return {
        ...fixture.frame(setup, 0, [0], collider ? radius : undefined),
        shapes: Array.from({ length: count }, (): IAutoMovieMotionHumanArmGeometry.IShape => ({
          part: 0, bone: "head", centre: position, radius,
          pose: { position, rotation }, shape: fixture.sphere(radius),
        })),
      };
    },
    context(frames: Frame[]): Context {
      return fixture.context([setup], [frames],
        frames.map((_: Frame, i: number): number => i / 32), false);
    },
  };
}

test("rotating obstacle frames carry the probe's lever arm through both sphere screens", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const probe: Arm = arm(1 / 4);
  for (const count of [1, 8]) {
    const opening: Frame = frame(0, false, false, count);
    for (const turn of [false, true, false]) {
      const end: Frame = frame(0, turn, false, count);
      // A fixed first member keeps the eight-shape group screen active.
      const c: Context = context([opening, count === 1 ? end : {
        ...end, shapes: [opening.shapes[0]!, ...end.shapes.slice(1)],
      }]);
      const hits: ISwept[] = prepareLinks(c, 0)(0, [1])([probe, probe]);
      // The audit joins carried endpoints, not points on the circular arc.
      assert.deepEqual(hits.map((hit: ISwept): number => hit.shape),
        turn ? count === 1 ? [0] : [1, 2, 3, 4, 5, 6, 7] : []);
      for (const hit of hits) {
        assert.equal(hit.start.x, 1 / 4);
        assert.equal(hit.to.x, -1 / 4);
        assert.equal(hit.clear, -1 / 64);
      }
    }
  }
});

test("distant turns share one link travel read and a closer trial still crosses", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const rotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(5);
  const reads: number[] = [];
  for (const count of [1, 8, 17]) {
    const opening: Frame = frame(1, false, false, count);
    const end: Frame = {
      ...opening,
      shapes: opening.shapes.map((s) => ({ ...s, pose: { ...s.pose, rotation } })),
    };
    const sweep: ReturnType<ReturnType<typeof prepareLinks>> =
      prepareLinks(context([opening, end]), 0)(0, [1]);
    const far: Arm = arm(0);
    const probe: readonly [IAutoMovieVector3, number] = far.probes[HUMAN_ARM_SURFACE_PROBE]!;
    let n: number = 0;
    Object.defineProperty(far.probes, HUMAN_ARM_SURFACE_PROBE, {
      get(): readonly [IAutoMovieVector3, number] { ++n; return probe; },
    });
    assert.deepEqual(sweep([arm(0), far]), []);
    reads.push(n);
    assert.equal(sweep([arm(0), arm(1)]).length, count);
  }
  assert.deepEqual(reads, [1, 1, 1]);
});

test("a missing middle collider cannot certify either adjacent probe chord", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const first: Frame = frame(0, false, true);
  const c: Context = context([first, frame(0), first]);
  const placed: Arm[] = [arm(1 / 4), arm(-1 / 4), arm(1 / 4)];
  const exact: ISwept[] = prepareLinks({ ...c, rested: (): boolean => true }, 0)(0, [1, 2])(placed);
  assert.deepEqual(exact.map((hit: ISwept): number[] => [hit.from, hit.clear]),
    [[0, -1 / 64], [1, -1 / 64]]);
  const reads: number[] = [];
  const hits: ISwept[] = prepareLinks(c, 0)(0, [1, 2])(placed, (at: number): IPlacedHumanArmColliders => ({
    shapes: [],
    solid: (): AutoMovieCorePhysicsGjkTypes.ISolid => {
      reads.push(at);
      return { points: [placed[at]!.wrist], radius: 1 / 64 };
    },
    bounds: (): never => { throw new Error("unexpected bounds query"); },
    boxDistance: (): never => { throw new Error("unexpected box query"); },
    distance: (): never => { throw new Error("unexpected distance query"); },
  }));
  assert.deepEqual(hits, exact);
  assert.deepEqual(reads, [0]);
});

test("a moving sphere is clear at tangency and loses its exemption on the next chord", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const c: Context = context([frame(-1 / 8), frame(1 / 8), frame(-1 / 8)]);
  c.allowed = (_: number, k: number): number => k === 0 ? -1 / 32 : 0;
  const sweep: ReturnType<ReturnType<typeof prepareLinks>> = prepareLinks(c, 0)(0, [1, 2]);
  for (const y of [1 / 32, 1 / 64, 0, 1 / 64]) {
    const probe: Arm = arm(0, y);
    const hits: ISwept[] = sweep([probe, probe, probe]);
    assert.deepEqual(hits.map((hit: ISwept): number[] => [hit.from, hit.clear]),
      y < 1 / 64 ? [[1, y - 1 / 64]] : []);
  }
});

test("an interior waypoint on a semicircle changes the clearance of its endpoint chord", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const fixed: Frame = frame(1 / 4);
  const c: Context = context([fixed, fixed, fixed]);
  const placed: Arm[] = [arm(0, -1 / 4), arm(1 / 4), arm(0, 1 / 4)];
  const interval: ReturnType<typeof prepareLinks> = prepareLinks(c, 0);
  assert.deepEqual(interval(0, [2])(placed), []);
  assert.deepEqual(interval(0, [1, 2])(placed).map((hit: ISwept): number => hit.clear),
    [-1 / 64, -1 / 64]);
});

test("an empty active set needs no placed links on short or long intervals", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  for (const n of [2, 65]) {
    const fixed: Frame = frame(2);
    const frames: Frame[] = new Array<Frame>(n).fill(fixed);
    const c: Context = context(frames);
    const placed: Arm[] = new Array<Arm>(n).fill(arm(0));
    const candidates: number[] = prepareReachableHumanArmShapes(fixed, HUMAN_ARM_TRAJECTORY_REACH)(placed[0]!);
    c.reachable = [new Array<number[]>(n).fill(candidates)];
    const path: number[] = Array.from({ length: n - 1 }, (_: unknown, i: number): number => i + 1);
    const hits: ISwept[] = prepareLinks(c, 0)(0, path)(placed, (): never => {
      throw new Error("A stationary out-of-reach obstacle requested a placed link");
    });
    assert.deepEqual(hits, []);
  }
});

test("an obstacle outside the arm's reach at both ends can cross between them", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  const frames: Frame[] = [frame(-2), frame(2)];
  const c: Context = context(frames);
  const probe: Arm = arm(0);
  c.reachable = [frames.map((at: Frame): number[] =>
    prepareReachableHumanArmShapes(at, HUMAN_ARM_TRAJECTORY_REACH)(probe))];
  assert.deepEqual(c.reachable, [[[], []]]);
  const hits: ISwept[] = prepareLinks(c, 0)(0, [1])([probe, probe]);
  assert.deepEqual(hits.map((hit: ISwept): number => hit.clear), [-1 / 64]);
});

test("a clear diagonal skips exact chords until one vertex changes in the same reader", (): void => {
  const { frame, arm, context }: ReturnType<typeof trial> = trial();
  for (const n of [2, 65]) {
    const fixed: Frame = frame(0, false, true);
    const c: Context = context(new Array<Frame>(n).fill(fixed));
    const path: number[] = Array.from({ length: n - 1 }, (_: unknown, i: number): number => i + 1);
    // Every chord lies on x + y = 1/4. Its box contains the origin but
    // its distance from it is at least 1/(4 sqrt(2)), beyond both radii.
    const placed: Arm[] = Array.from({ length: n }, (_: unknown, i: number): Arm =>
      i % 2 === 0 ? arm(1 / 4) : arm(0, 1 / 4));
    let ends: number = 0;
    c.allowed = (): number => { ++ends; return 0; };
    const full: ReturnType<ReturnType<typeof prepareLinks>> =
      prepareLinks({ ...c, rested: (): boolean => true }, 0)(0, path);
    const sweep: ReturnType<ReturnType<typeof prepareLinks>> = prepareLinks(c, 0)(0, path);
    const colliders: (at: number) => IPlacedHumanArmColliders = (at: number): IPlacedHumanArmColliders => ({
      shapes: [],
      solid: (): AutoMovieCorePhysicsGjkTypes.ISolid => ({ points: [placed[at]!.wrist], radius: 1 / 64 }),
      bounds: (): never => { throw new Error("unexpected bounds query"); },
      boxDistance: (): never => { throw new Error("unexpected box query"); },
      distance: (): never => { throw new Error("unexpected distance query"); },
    });
    assert.deepEqual(full(placed), []);
    assert.equal(ends, 2 * (n - 1));
    ends = 0;
    assert.deepEqual(sweep(placed, colliders), []);
    assert.equal(ends, 0);
    const middle: number = Math.floor(n / 2);
    const original: Arm = placed[middle]!;
    placed[middle] = arm(0);
    const hits: ISwept[] = sweep(placed, colliders);
    assert.equal(ends, n === 2 ? 2 : 4);
    assert.deepEqual(hits.map((hit: ISwept): number => hit.from),
      n === 2 ? [0] : [middle - 1, middle]);
    assert.deepEqual(hits, full(placed));
    placed[middle] = original;
    ends = 0;
    assert.deepEqual(sweep(placed, colliders), []);
    assert.equal(ends, 0);
  }
});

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
      bounds: (): never => { throw new Error("unexpected bounds query"); },
      boxDistance: (): never => { throw new Error("unexpected box query"); },
      distance: (): never => { throw new Error("unexpected distance query"); },
    }));
    assert.equal(hits.length, 1);
    assert.equal(hits[0]!.from, step);
    assert.equal(hits[0]!.other, step + 1);
    assert.ok(nclose(hits[0]!.clear, -radius, 1e-12));
    assert.deepEqual(reads, [1, 1, 1, 1]);
  }
});
