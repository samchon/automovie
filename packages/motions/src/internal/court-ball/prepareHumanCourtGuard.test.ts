import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCourtGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanCourtGuard } from "./prepareHumanCourtGuard";

/**
 * Stand with the root, not the floor point, over the given ground point: the
 * quiet stance sets the pelvis forward of its feet's floor point.
 */
function prepareRootedStand(
  body: IAutoMovieMotionHumanBody,
): (root: Pick<IAutoMovieVector3, "x" | "z">, yaw: number) => IAutoMovieMotionHumanPosture {
  const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(body);
  return (root, yaw) => {
    const probe: IAutoMovieVector3 = stand({ x: 0, y: 0, z: 0 }, yaw).root;
    return stand({ x: root.x - probe.x, y: 0, z: root.z - probe.z }, yaw);
  };
}

/** The defender's entry root: the fixture's quiet stance at the origin facing +Z. */
function entryRoot(body: IAutoMovieMotionHumanBody): IAutoMovieVector3 {
  return prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0).root;
}

/**
 * A still opponent one gap ahead of the defender's root, facing the defender,
 * with the protected point behind the defender: the guard line holds the
 * defender in place.
 */
async function guard(
  contest?: IAutoMovieMotionHumanCourtGuard["contest"],
): Promise<ReturnType<typeof prepareHumanCourtGuard>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const root: IAutoMovieVector3 = entryRoot(body);
  const opponent: IAutoMovieMotionHumanPosture = prepareRootedStand(body)({ x: root.x, z: root.z + 1 }, 180);
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard> = motionActionContext(
    body,
    {
      opponent: "b",
      protect: { x: root.x, y: 0, z: root.z - 5 },
      gap: 1,
      seconds: 1,
      ...(contest === undefined ? {} : { contest }),
    },
    {
      partners: [{
        subject: "b",
        body,
        plan: { end: 2, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => opponent },
      }],
    },
  );
  return prepareHumanCourtGuard(context);
}

test("a planted guard publishes its shared yields and an occurrence-owned cut", async (): Promise<void> => {
  const first: ReturnType<typeof prepareHumanCourtGuard> = await guard();
  const second: ReturnType<typeof prepareHumanCourtGuard> = await guard();
  assert.ok(first.success && second.success);
  assert.equal(first.value.family, "walk");
  assert.equal(first.value.yields, GAIT_YIELDS);
  assert.equal(first.value.interrupts.any?.length, 1);
  assert.notEqual(first.value.interrupts, second.value.interrupts);
});

/**
 * Guard the protected point against an opponent whose root follows `place`,
 * both given from the defender's entry root.
 */
async function guardAgainst(
  place: (t: number) => { position: Pick<IAutoMovieVector3, "x" | "z">; yaw: number },
  params: { protect: IAutoMovieVector3; seconds: number },
): Promise<ReturnType<typeof prepareHumanCourtGuard>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const root: IAutoMovieVector3 = entryRoot(body);
  const stand: ReturnType<typeof prepareRootedStand> = prepareRootedStand(body);
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard> = motionActionContext(
    body,
    {
      opponent: "b",
      gap: 1,
      seconds: params.seconds,
      protect: { x: root.x + params.protect.x, y: 0, z: root.z + params.protect.z },
    },
    {
      partners: [{
        subject: "b",
        body,
        plan: {
          end: params.seconds,
          events: [],
          contacts: [],
          posture: (t: number): IAutoMovieMotionHumanPosture => {
            const { position, yaw }: ReturnType<typeof place> = place(t);
            return stand({ x: root.x + position.x, z: root.z + position.z }, yaw);
          },
        },
      }],
    },
  );
  return prepareHumanCourtGuard(context);
}

test("a planted guard the opponent circles publishes the aligned prefix", async (): Promise<void> => {
  // Just beyond the gap from the protected point, the defender stays within
  // the site tolerance while the line to the opponent turns 90 degrees.
  const radius: number = 1.004;
  const result: ReturnType<typeof prepareHumanCourtGuard> = await guardAgainst(
    (t: number) => {
      const angle: number = Math.PI / 2 * t;
      return {
        position: { x: radius * Math.sin(angle), z: radius * Math.cos(angle) },
        yaw: 180 + angle * 180 / Math.PI,
      };
    },
    { protect: { x: 0, y: 0, z: 0 }, seconds: 1 },
  );
  assert.ok(!result.success);
  assert.ok(result.value !== null);
  assert.equal(result.errors[0]?.axis, "facing");
  assert.ok(result.value.end > 0 && result.value.end < 1);
  // The prefix keeps the guard's family but no planned phase event.
  assert.equal(result.value.family, "walk");
  assert.deepEqual(result.value.events, []);
});

test("a guard overtaken mid-window keeps its stepped prefix", async (): Promise<void> => {
  const result: ReturnType<typeof prepareHumanCourtGuard> = await guardAgainst(
    (t: number) => ({ position: { x: 0, z: 1 - t }, yaw: 180 }),
    { protect: { x: 0, y: 0, z: -2 }, seconds: 3 },
  );
  assert.ok(!result.success);
  assert.ok(result.value !== null);
  assert.equal(result.errors[0]?.axis, "gap");
  assert.ok(result.value.tracks.length > 0);
  assert.equal(result.value.family, "walk");
});

test("only a requested contest raises a hand over the watched crouch", async (): Promise<void> => {
  const watching: ReturnType<typeof prepareHumanCourtGuard> = await guard();
  const contesting: ReturnType<typeof prepareHumanCourtGuard> = await guard("right");
  assert.ok(watching.success && contesting.success);
  assert.ok(contesting.value.tracks.length > watching.value.tracks.length);
  assert.equal(contesting.value.yields, GAIT_YIELDS);
});
