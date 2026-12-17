import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { expressiveMimeWall } from "./expressiveMimeWall";

/**
 * A right palm on a wall facing the performer, 0.25 m below and 0.45 m before
 * the right shoulder: 0.75 s approach, 0.5 s hold and 0.75 s recovery.
 */
describe("expressiveMimeWall", () => {
  test("touches the wall after the approach and releases it after the hold", async () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(expressiveMimeWall(await context(0)));
    assert.ok(nclose(plan.end, 0.75 + 0.5 + 0.75));
    assert.equal(plan.decisive, "wallTouched");
    assert.deepEqual(plan.events.map(({ name }) => name), ["wallTouched", "wallReleased"]);
    assert.ok(nclose(plan.events[0]!.time, 0.75));
    assert.ok(nclose(plan.events[1]!.time, 1.25));
    for (const action of ["stand", "walk"] as const)
      assert.equal(plan.interrupts[action]?.[0]?.window.start, "wallReleased");
  });

  test("leaves only the entered foot plants as material contact: the wall is imaginary", async () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(expressiveMimeWall(await context(0)));
    assert.deepEqual(
      plan.contacts.map(({ part, kind, support }) => [part, kind, support.kind]),
      [["leftFoot", "plant", "ground"], ["rightFoot", "plant", "ground"]],
    );
  });

  test("refuses a wall beyond the arm's reach", async () => {
    const far = await context(2);
    assert.equal(readMotionFinding(expressiveMimeWall(far)).kind, "reach");
  });

  test("refuses a negative approach before the arm is prepared", async (): Promise<void> => {
    const wall: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall> = await context(0);
    const refused: ReturnType<typeof expressiveMimeWall> = expressiveMimeWall({ ...wall, params: { ...wall.params, approach: -1 } });
    assert.equal(readMotionFinding(refused).kind, "parameter");
    assert.equal(refused.value, null);
  });

  test("binds each occurrence's own lengths on the shared compiled plan", async (): Promise<void> => {
    const held: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall> = await context(0);
    const longer: IAutoMovieMotionHumanPrepared = requireMotionValue(
      expressiveMimeWall({ ...held, params: { ...held.params, hold: 1 } }),
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(expressiveMimeWall(await context(0)));
    assert.ok(nclose(longer.end, 0.75 + 1 + 0.75));
    assert.ok(nclose(plan.end, 0.75 + 0.5 + 0.75));
  });
});

/** The wall context, pushed `beyond` metres further forward. */
async function context(
  beyond: number,
): Promise<IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(entry.entry.pose)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  return {
    ...entry,
    params: {
      side: "right",
      wall: {
        type: "world",
        transform: {
          position: { x: shoulder.x, y: shoulder.y - 0.25, z: shoulder.z + 0.45 + beyond },
          rotation: AutoMovieCoreMath.rotationBetween({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }),
        },
      },
      approach: 0.75,
      hold: 0.5,
      recover: 0.75,
    },
  };
}
