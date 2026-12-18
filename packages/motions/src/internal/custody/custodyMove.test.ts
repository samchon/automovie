import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import { AutoMovieCoreRigidTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { custodyMove } from "./custodyMove";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("custodyMove", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(
      AutoMovieArchetypeVaultingPole.create({ series: "305" }),
    );
    const grip: IAutoMovieVector3 = model.affordances!.find(
      ({ id }) => id === "topGrip",
    )!.frame.translation;
    const socket: IAutoMovieVector3 = prepareOffset(body, "right", "grip")().point;
    const wrist: IAutoMovieRigidTransform = prepareHumanPostureLinkFrame(
      body,
      "rightHand",
    )(motionActionContext(body, {}).entry.posture);
    // The pole stands in the hand as the action is entered.
    const placed: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(wrist)(
      AutoMovieCoreVector3.subtract(socket, grip),
    );
    context = motionActionContext(body, {}, {
      props: [
        AutoMovieMotionHumanObject.prop("pole", model, {
          at: placed,
          yaw: 0,
        }),
      ],
      holds: { right: "pole" },
      carried: {
        right: {
          position: AutoMovieCoreVector3.subtract(socket, grip),
          rotation: IDENTITY,
        },
      },
    });
  });

  test("reads a key stated from the moved prop where the prop was entered", () => {
    const kept: IAutoMovieMotionHumanCustody.IKey<"hold" | "end">["pose"] = {
      type: "root",
      entity: "pole",
    };
    const moved = move([
      { time: "hold", pose: kept },
      { time: "end", pose: kept },
    ]);
    assert.ok(moved.success, JSON.stringify(!moved.success && moved.errors));
  });

  test("refuses to turn a place stated from other frames upright", () => {
    const moved = move(
      [{ time: "end", pose: { type: "root", entity: "pole" } }],
      "upright",
    );
    assert.ok(!moved.success);
    assert.deepEqual(
      moved.errors.map(({ axis }) => axis),
      ["path[0].pose"],
    );
  });

  function move(
    path: IAutoMovieMotionHumanCustody.IKey<"hold" | "end">[],
    orientation?: "upright",
  ): ReturnType<typeof custodyMove> {
    return custodyMove(context, {
      phases: requireMotionValue(
        prepareAuthoredHumanPhaseSequenceResult(context, {
          phases: [{ name: "hold", length: 1, fixed: true, event: false }],
        }),
      ),
      prop: "pole",
      lead: "right",
      frame: { type: "root" },
      path,
      ...(orientation === undefined ? {} : { orientation }),
    } as Parameters<typeof custodyMove>[1]);
  }
});
