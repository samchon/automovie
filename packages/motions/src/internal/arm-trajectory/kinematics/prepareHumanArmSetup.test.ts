import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  AutoMovieHumanSide,
} from "@automovie/interface";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import { prepareHumanArmFrame } from "./prepareHumanArmFrame";
import { prepareHumanArmSetup } from "./prepareHumanArmSetup";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";

/**
 * Two partner hulls share a carrier bone, pose, vertex count and box bounds.
 * Their opposed diagonal faces put the same real arm probe outside one hull and
 * inside the other. A copied record of the first hull still aliases it. Both
 * orders keep separate shape and corner parts. Only the declared rest's part
 * belongs to the rest set, and the other hull obstructs the arm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes equal coarse geometry, opposite signed clearance and the duplicate alias.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both orderings through the trajectory context and reads the placed frame, corners, exact distances and collision pairs.
 * @evidence contracts/development/testing.md#independent-expectations The tetrahedra's opposite diagonal planes give signed distances of minus one half and plus two and one half half-widths divided by the normal's length.
 */
describe("prepareHumanArmSetup partner hulls", () => {
  test("keeps two partner hulls on one carrier bone as separate obstructing parts", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
      body,
      "left",
    );
    const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
    const own: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
      setup,
    )(prepareHumanArmFrame(setup, true)({ pose, others: [] }))(coordinates);
    const point: IAutoMovieVector3 = own.probes[HUMAN_ARM_SURFACE_PROBE]![0];
    const h: number = 1 / 16;
    const placed: IAutoMovieRigidTransform = {
      position: { x: point.x + h / 2, y: point.y + h / 2, z: point.z + h / 2 },
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    function hull(sign: number): IAutoMovieMotionHumanColliders.IPlaced {
      return {
        bone: "rightLowerArm",
        pose: placed,
        shapes: [
          {
            id: "partner-forearm",
            kind: "hull",
            material: "rubber",
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            points: [
              { x: sign * h, y: sign * h, z: sign * h },
              { x: -sign * h, y: sign * h, z: sign * h },
              { x: sign * h, y: -sign * h, z: sign * h },
              { x: sign * h, y: sign * h, z: -sign * h },
            ],
          },
        ],
      };
    }
    const resting = hull(1);
    const copy = hull(1);
    const obstacle = hull(-1);
    for (const others of [
      [resting, obstacle, copy, resting],
      [obstacle, resting, copy, resting],
    ]) {
      const context: IHumanArmTrajectoryModelContext =
        prepareHumanArmTrajectoryContext(body, ["left"])({
          body,
          times: [0],
          bases: [{ pose, others, rests: [copy] }],
          arms: [
            {
              side: "left",
              rest: prepareDecodeHumanArm(setup)(coordinates),
              sites: [undefined],
            },
          ],
          still: true,
        });
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
        context.frames[0]![0]!;
      const foreign = frame.shapes.flatMap((shape, i) =>
        shape.part >= body.tangle.parts.length ? [i] : [],
      );
      assert.deepStrictEqual(foreign.map((i) => frame.shapes[i]!.shape), others.slice(0, 2).map((segment) => segment.shapes[0]), "first representative of each distinct partner hull");
      const first = resting === others[0] ? foreign[0]! : foreign[1]!;
      const second = obstacle === others[0] ? foreign[0]! : foreign[1]!;
      const restedPart = frame.shapes[first]!.part;
      const obstaclePart = frame.shapes[second]!.part;
      assert.deepStrictEqual([...frame.resting], [restedPart], "only the copied rest's original part is rested");
      assert.ok([restedPart, obstaclePart].every((part) =>
          frame.body.some((corner) => corner.part === part),
        ), "both hulls contribute body corners");
      assert.ok(nclose(
          context.gap(frame.shapes[first]!)(point, point),
          (2.5 * h) / Math.sqrt(3),
          1e-12,
        ) &&
          nclose(
            context.gap(frame.shapes[second]!)(point, point),
            (-0.5 * h) / Math.sqrt(3),
            1e-12,
          ), "the probe is outside the declared rest and inside the other hull");
      const arm = preparePlaceHumanArm(setup)(frame)(coordinates);
      assert.ok(Array.from(
          humanArmTrajectoryPairsPrepareDeepest(context, 0)(0)(arm),
        ).some((pair) => pair.shape === second && pair.short > 0 && !pair.rested), "the trajectory reports the independent obstruction");
    }
  });
});

/**
 * A static pair reads one owned skeleton without replacing distinct arm views.
 *
 * Scenarios:
 * 1. Two arms at three keys share the one exact pose placement. Each frame's
 *    shoulder and tip still agree with an independently prepared frame.
 * 2. A separate right-arm base and alternate fingertip pose keep their own
 *    reads. Translating that base moves only the right shoulder.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the shared placement and separately resolved arm and fingertip frames.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares trajectory contexts with independent, shared and explicitly sided poses and checks the reported shoulder and tip frames.
 * @evidence contracts/development/testing.md#independent-expectations Two arms and three keys give six independent reads, and the authored 125 mm translation moves only the independently placed right shoulder.
 */
describe("prepareHumanArmSetup shared pose", () => {
  test("reads one placed skeleton for both arms without merging their bases or tips", async () => {
    const original: IAutoMovieMotionHumanBody = await humanFixtureBody(
      "m-average",
    );
    const pose: IAutoMoviePose = motionActionContext(original, {}).entry.pose;
    let reads: number = 0;
    const body: IAutoMovieMotionHumanBody = {
      ...original,
      poseResolution: {
        ...original.poseResolution,
        resolveMap(input) {
          ++reads;
          return original.poseResolution.resolveMap(input);
        },
      },
    };
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    const prepare: ReturnType<typeof prepareHumanArmTrajectoryContext> =
      prepareHumanArmTrajectoryContext(body, sides);
    const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
    const times: readonly number[] = [0, 1, 2];
    const arms: IHumanArmTrajectoryContextProblem["arms"] = sides.map((side) => ({
      side,
      rest: prepareDecodeHumanArm(prepareHumanArmSetup(body, side))(coordinates),
      sites: times.map(() => undefined),
    }));
    const base = { pose, others: [] };
    const distinctBases = times.map(() => ({ pose, others: [] }));
    const problem: IHumanArmTrajectoryContextProblem = {
      body,
      times,
      arms,
      bases: [base, base, base],
      still: true,
    };
    reads = 0;
    const independent: IHumanArmTrajectoryModelContext = prepare({
      ...problem,
      bases: distinctBases,
    });
    assert.deepStrictEqual(reads, 6, "each independent arm reads each key");

    reads = 0;
    const repeated: IHumanArmTrajectoryModelContext = prepare(problem);
    assert.deepStrictEqual(reads, 2, "identical consecutive bases reuse one read per arm");
    assert.ok(repeated.frames.every((frames, a) =>
        frames.every(
          (frame, k) =>
            sameShoulder(frame, independent.frames[a]![k]!) &&
            vclose(frame.tip, independent.frames[a]![k]!.tip, 1e-12),
        ),
      ), "repeated base reuse preserves both frames");
  
    reads = 0;
    const placed = { base, bones: body.poseResolution.resolveMap(pose) };
    const shared: IHumanArmTrajectoryModelContext = prepare(
      problem,
      undefined,
      placed,
    );
    assert.deepStrictEqual(reads, 1, "the prepared placement serves both arms and all keys");
    assert.ok(shared.frames.every((frames, a) =>
        frames.every(
          (frame, k) =>
            sameShoulder(frame, independent.frames[a]![k]!) &&
            vclose(frame.tip, independent.frames[a]![k]!.tip, 1e-12),
        ),
      ), "shared placement preserves both frames");
  
    const root = pose.root ?? AutoMovieEngineTransform.identity();
    const displacement: number = 0.125;
    const right = {
      ...base,
      pose: {
        ...pose,
        root: {
          ...root,
          translation: {
            ...root.translation,
            x: root.translation.x + displacement,
          },
        },
      },
      tip: pose,
    };
    const sidedBases = times.map(() => ({
      ...base,
      arms: [base, { ...right }],
    }));
    const split: IHumanArmTrajectoryModelContext = prepare(
      { ...problem, bases: sidedBases },
      undefined,
      placed,
    );
    assert.deepStrictEqual(reads, 7, "the right base and tip each keep three reads");
    assert.ok(split.frames[0]!.every((frame, k) =>
        sameShoulder(frame, shared.frames[0]![k]!),
      ) &&
        split.frames[1]!.every((frame, k) =>
          sameShoulder(frame, shared.frames[1]![k]!, displacement),
        ), "the different base changes only the right shoulder");
  });

  
  /** Compare displayed shoulders, requiring both frames to have placed one. */
  function sameShoulder(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    reference: IAutoMovieMotionHumanArmGeometry.IFrame,
    displacement: number = 0,
  ): boolean {
    const { shoulder } = reference;
    return (
      frame.shoulder !== undefined &&
      shoulder !== undefined &&
      vclose(frame.shoulder, { ...shoulder, x: shoulder.x + displacement }, 1e-12)
    );
  }
});
