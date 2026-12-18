import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanObject } from "../../../index";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { prepareHumanMaterialContactPosture } from "../../material-contact/posture/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContact } from "../../material-contact/site/prepareHumanMaterialContact";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { readHumanFrameProp } from "../../reference-frames/readHumanFrameProp";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { motionHumanLieOn } from "./motionHumanLieOn";
import { prepareLieOnSurfaceSeatKey } from "./prepareLieOnSurfaceSeatKey";

test("one collider map per roll sample leaves only the two bearing reads and live carrier motion", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: Extract<ReturnType<typeof AutoMovieArchetypeBed.create>, { success: true }>["value"] =
    requireArchetypeFixture(AutoMovieArchetypeBed.create({ kind: "single" }));
  const bed: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bed", model, { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: false },
  );
  const edge: ReturnType<typeof model.affordance> = model.affordance("rightSide");
  const seat: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(bed.frame)({
    position: edge.frame.translation, rotation: edge.frame.rotation,
  });
  // Place the upper leg tangent to the seat without planning a preceding sit.
  const hip: number = seat.position.y + body.measure.thighRadius;
  const seated: IAutoMovieMotionHumanPosture = {
    ...prepareLieOnSurfaceSeatKey(body)(hip, 0).pose,
    root: { ...seat.position, y: hip - body.rest[AutoMovieCoreBoneIndex.hips]!.y },
    yaw: 90,
    limbs: {},
  };
  let shift: number = 0;
  const seconds: number[] = [];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    posture: seated,
    base: { kind: "seated" },
    supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: bed.subject, point: edge.id } }],
    props: [{
      ...bed,
      motion: (time: number): IAutoMovieRigidTransform => {
        seconds.push(time);
        return { ...bed.frame, position: { ...bed.frame.position, x: bed.frame.position.x + shift } };
      },
    }],
  });
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult<string>(context, {
      phases: [{ name: "lower", length: 1 }, { name: "side", length: 1 }, { name: "back", length: 1 }],
    }),
  );
  const maps: string[] = [];
  const orientations: Set<string> = new Set();
  function count(
    demand: IAutoMovieSkeletonPoseResolution.IBoneDemand,
    name: string,
  ): IAutoMovieSkeletonPoseResolution.IBoneDemand {
    return {
      ...demand,
      map: (pose: IAutoMoviePose): IAutoMovieResolvedBones => {
        maps.push(name);
        if (name === "exterior") {
          const { x, y, z, w } = pose.root!.rotation;
          orientations.add(`${x},${y},${z},${w}`);
        }
        return demand.map(pose);
      },
    };
  }
  const observed: IAutoMovieMotionHumanBody = {
    ...body,
    colliderBones: count(body.colliderBones, "exterior"),
    poseResolution: {
      ...body.poseResolution,
      prepareBones: (names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand =>
        count(body.poseResolution.prepareBones(names), names.join("+")),
    },
  };
  const plan: IHumanPlan = requireMotionValue(motionHumanLieOn({ ...context, body: observed }, {
    phases, start: "lower", times: ["side", "back"], prop: bed.subject, edge: edge.id,
  }));
  // The roll also tests interior heights. Each such sample shares the
  // exterior map with the torso instead of binding a second FK demand.
  assert.ok(maps.length > 5);
  assert.ok(maps.slice(0, -2).every((name: string): boolean => name === "exterior"));
  // The shortest roll visits each orientation once. Only its lateral
  // boundary also belongs to the preceding stage's separate joint blend.
  assert.ok(maps.length - 2 <= orientations.size + 1);
  assert.deepEqual(maps.slice(-2), ["hips+spine+chest", "hips+spine+chest+head"]);
  const prepared: number = maps.length;
  const terminal: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
  const site: NonNullable<ReturnType<ReturnType<typeof prepareHumanMaterialContact>>> =
    prepareHumanMaterialContact(readHumanFrameProp(context, bed.subject)!, "surface")(0)!;
  const frame: IAutoMovieRigidTransform = requireMotionValue(site.opening()).frame;
  const exterior: IAutoMovieMotionHumanContactWindow.IMaterial =
    requireMotionValue(prepareHumanMaterialContactPosture(body, site))(terminal, frame)!;
  // A fresh full solve places the minimum on the face at the exact endpoint.
  // Allow only rounding in metre-scale frame transforms, not curve tolerance.
  assert.ok(Math.abs(exterior.clearance) <= 1e-12);
  seconds.length = 0;
  shift = 0.25;
  const shifted: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
  assert.ok(Math.abs(shifted.root.x - terminal.root.x - shift) <= 1e-12);
  for (const time of [1.5, 2, 1, 1.5]) plan.posture(time);
  assert.deepEqual(seconds, [plan.end, 1.5, 2, 1, 1.5]);
  assert.equal(maps.length, prepared);
});
