import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import { motionHumanArmPlannedReads } from "./motionHumanArmPlannedReads";
import { prepareProjectHumanLimb } from "./prepareProjectHumanLimb";

function prepare(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanArmPlanned.IPlanned["goal"],
  fingers?: IAutoMovieMotionHumanPosture["joints"],
): IHumanArmPlannedReads {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  const carry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side: "right",
    rest: { ...prepareHumanArmAnglesAngles("right")(entry.pose), fingers },
    goal,
    weight: (t: number): number => t,
  };
  return motionHumanArmPlannedReads({
    body,
    span: { start: 0, ready: 1, relax: 2, end: 3 },
    arms: [{ carry, place: -1 }],
    projection: body.projection,
    before: (): IAutoMovieMotionHumanPosture => entry.posture,
  }, {
    prefix: entry.posture,
    resolve: prepareResolveHumanPosture(body),
    fits: [prepareProjectHumanLimb(body, "rightArm")],
  });
}

test("base reads each new obstacle view once regardless of preceding stations", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  for (const size of [4, 32]) {
    let reads: number = 0;
    let calls: number = 0;
    const planned: IHumanArmPlannedReads = prepare(context, (): IAutoMovieHumanLimbGoal => {
      ++calls;
      const clear: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      return {
        point: { x: 0, y: 1, z: 0.2 },
        bend: { x: -0.3, y: 1, z: 0 },
        get clear(): IAutoMovieMotionHumanColliders.IPlaced[] {
          ++reads;
          return clear;
        },
      };
    });
    assert.equal(reads, 0);
    const times: number[] = Array.from({ length: size }, (_: unknown, i: number): number => 1 + i / size);
    const bases: ReturnType<typeof planned.base>[] = times.map((t: number): ReturnType<typeof planned.base> => planned.base(t));
    assert.equal(calls, size);
    assert.equal(reads, size);
    for (const i of [...times.keys()].reverse().concat(0, 2, 1, 2))
      assert.equal(planned.base(times[i]!), bases[i]);
    assert.equal(calls, size);
    assert.equal(reads, size);
  }
});

test("a reused goal must grow the same obstacle again when its clearance changes", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const goal: IAutoMovieHumanLimbGoal = {
    point: pose.position,
    bend: { x: -0.3, y: 1, z: 0 },
    clear: [{
      bone: "chest",
      pose,
      shapes: [{ kind: "sphere", id: "outer", material: "skin", transform: pose, radius: 0.1 }],
    }],
  };
  const planned: IHumanArmPlannedReads = prepare(context, (): IAutoMovieHumanLimbGoal => goal);
  const initial: ReturnType<typeof planned.base> = planned.base(1);
  assert.equal(planned.base(1.125), initial);
  goal.clearance = 0.02;
  const changed: ReturnType<typeof planned.base> = planned.base(1.5);
  const original: IAutoMoviePhysicalShape = planned.base(1).others[0]!.shapes[0]!;
  const expanded: IAutoMoviePhysicalShape = changed.others[0]!.shapes[0]!;
  assert.ok(original.kind === "sphere" && expanded.kind === "sphere");
  assert.ok(nclose(original.radius, 0.1, 0));
  assert.ok(nclose(expanded.radius, 0.12, 1e-15));
});

test("reaching reads live digit endpoints once, skips interpolation at the ends and never binds old samples again", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  let reads: number = 0;
  let opposite: number = 0;
  let angle: number = 12;
  const planned: IHumanArmPlannedReads = prepare(context, (): IAutoMovieHumanLimbGoal => ({
    point: { x: 0, y: 1, z: 0.2 },
    bend: { x: -0.3, y: 1, z: 0 },
    clear: [],
  }), {
    get rightIndexDistal(): [number, number, number] {
      ++reads;
      return [angle, 0, 0];
    },
    get leftIndexDistal(): [number, number, number] {
      ++opposite;
      return [4, 3, 2];
    },
  });
  assert.equal(reads, 0);
  planned.base(1);
  assert.equal(reads, 0);
  const end: number = planned.instants[0]!.fingers![0]!.rightIndexDistal?.[0] ?? angle;
  planned.base(0.5);
  assert.equal(reads, 1);
  assert.equal(opposite, 1);
  assert.ok(nclose(planned.instants[1]!.fingers![0]!.leftIndexDistal![0], 4, 0));
  const half: number = planned.instants[1]!.fingers![0]!.rightIndexDistal![0];
  assert.ok(nclose(half, (angle + end) / 2, 1e-12));
  angle = 24;
  planned.base(0.25);
  assert.equal(reads, 2);
  const target: number = planned.instants[0]!.fingers![0]!.rightIndexDistal?.[0] ?? angle;
  assert.ok(nclose(planned.instants[2]!.fingers![0]!.rightIndexDistal![0], 18 + target / 4, 1e-12));
  planned.base(0.5);
  planned.base(1);
  assert.equal(reads, 2);
  assert.ok(nclose(planned.instants[1]!.fingers![0]!.rightIndexDistal![0], half, 0));
  // At the entry no blend is needed. Preparing a two-key interpolator
  // here would read the opposite hand even though clearance uses only the right.
  assert.equal(opposite, 2);
  planned.base(0);
  assert.equal(opposite, 2);
});
