import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import {
  AutoMovieMotionHumanObject,
  HumanMotionAbort,
} from "../../index";
import { HumanGraspTarget } from "../grasp-target/HumanGraspTarget";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import { prepareInitialPropHolds } from "./prepareInitialPropHolds";
import { captureRefusal } from "../test/motions/captureRefusal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: HumanMotionAbort | null = captureRefusal(
    isHumanMotionAbort,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}

/**
 * `prepareInitialPropHolds` resolves the props a performer holds from the
 * film's start (`IAutoMovieMotionHumanProp.held`) through the grasp of the
 * gripped affordance.
 *
 * Scenarios, on an m-average performer and a carton with side handles held by
 * its right handle in the right hand:
 *
 * 1. Wherever the carton lies, the grip frame of the hand its grasp lays on
 *    the handle (the grip socket's point with the hand's rotation), composed
 *    with the resolved offset, gives the carton's own frame: the offset is the
 *    carton in the hand, independent of where either is.
 * 2. The closed digits are the closure `prepareCloseHumanGrip` gives at that grasp.
 * 3. Another performer's held prop is not this performer's.
 * 4. Refusals by kind and axis: a held prop also worn (`parameter`,
 *    `props.carton.held`), an affordance the carton does not declare
 *    (`affordance`, `props.carton.held.site`), and two props in one hand
 *    (`parameter`, `props.<second>.held`).
 * 5. Resolving twice gives the same records.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the rigid-offset identity, the closure identity, the holder filter and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the holds on a stored body and a stock carton, then recomposes the carton through the grasp at an unrelated placement.
 * @evidence contracts/development/testing.md#independent-expectations A rigid hold's offset is the inverse of the grip frame in the prop's frame, so the grip frame at any placement composed with it returns that placement; 1e-9 m and 1e-9 of a unit quaternion absorb the composed rotations' binary64 rounding.
 */
describe("prepareInitialPropHolds", () => {
  test("resolves the props held from the film's start through the gripped affordance's grasp", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const carton: IAutoMovieMotionHumanProp = {
      ...AutoMovieMotionHumanObject.prop(
        "carton",
        requireArchetypeFixture(AutoMovieArchetypeBox.create({
          width: 0.43,
          height: 0.33,
          depth: 0.36,
          sideHandles: true,
        })),
        { type: "floor", at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
      ),
      held: { subject: "ann", side: "right", site: "right" },
    };

    // 1. The offset is the carton in the hand.
    const [held] = prepareInitialPropHolds(body, "ann", [carton]);
    assert.ok(held !== undefined && held.prop === "carton" && held.side === "right", "one hold of the carton in the right hand");
    const placement: IAutoMovieRigidTransform = {
      position: { x: 0.7, y: 1.1, z: -0.3 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
        x: 0.3,
        y: 1,
        z: -0.2,
      })(65),
    };
    const grasp: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
      carton,
      "right",
    );
    const hand: ReturnType<typeof prepareHumanGraspHand> = prepareHumanGraspHand(
      body,
      "right",
    );
    const wrist: IAutoMovieMotionHumanHand.IWrist = hand(grasp.at(placement));
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        humanHandPrepareOffset(body, "right", "grip")().point,
      ),
    );
    const composed: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        socket,
        AutoMovieEngineQuaternion.rotateVector(
          wrist.rotation,
          held!.offset.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        wrist.rotation,
        held!.offset.rotation,
      ),
    };
    assert.ok(vclose(composed.position, placement.position, 1e-9) &&
        qclose(composed.rotation, placement.rotation, 1e-9), "the grip frame with the offset gives the carton's frame");

    // 2. The closed digits.
    const local: IAutoMovieMotionHumanGrasp.ITarget = grasp.at({
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.deepStrictEqual(held!.fingers, prepareCloseHumanGrip(body, "right", local.grip)(hand(local), local.colliders)
        .joints, "the digits are the grasp's closure");

    // 3. Another performer's prop.
    assert.deepStrictEqual(prepareInitialPropHolds(body, "bob", [carton]), [], "another performer holds nothing of it");

    // 4. Refusals.
    assert.deepStrictEqual(refusal(() =>
        prepareInitialPropHolds(body, "ann", [
          {
            ...carton,
            worn: {
              subject: "ann",
              bone: "head",
              offset: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ]),
      ), ["parameter", "props.carton.held"], "a held prop also worn refuses");
    assert.deepStrictEqual(refusal(() =>
        prepareInitialPropHolds(body, "ann", [
          { ...carton, held: { subject: "ann", side: "right", site: "spout" } },
        ]),
      ), ["affordance", "props.carton.held.site"], "an undeclared affordance refuses");
    assert.deepStrictEqual(refusal(() =>
        prepareInitialPropHolds(body, "ann", [
          carton,
          { ...carton, subject: "crate" },
        ]),
      ), ["parameter", "props.crate.held"], "two props in one hand refuse");

    // 5. Determinism.
    assert.deepStrictEqual(JSON.stringify(prepareInitialPropHolds(body, "ann", [carton])), JSON.stringify([held]), "resolving twice gives the same records");
  });
});
