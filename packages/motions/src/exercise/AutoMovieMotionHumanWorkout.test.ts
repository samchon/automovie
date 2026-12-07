import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWorkout,
} from "../index";
import {
  workoutTemplatePlanFixtures,
} from "../internal/test/motions/authoring/workoutTemplatePlanFixtures";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Pin the four support stations of each staged floor hold.
 *
 * Scenarios:
 *
 * 1. Plank bears on toe tips. Downward dog bears on whole soles.
 * 2. The four windows remain open from entry through the fixed hold.
 * 3. The terminal pose declares a leaning base and admits no cut.
 *
 */
describe("exercise workout template plan floor", () => {
  const { IDENTITY, time } = workoutTemplatePlanFixtures;

  /** Fit the plan at fixed stations taken from the fixture's staged pose. */
  function station(
    bones: IAutoMovieResolvedBones,
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): IAutoMovieMotionFrameTargetWorld {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame)(
        bones[AutoMovieEngineBoneIndex[frame.bone]]!,
      );
    return {
      type: "world",
      transform: {
        position: placed.point,
        rotation: AutoMovieEngineMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          AutoMovieEngineVector3.scale(placed.normal, -1),
        ),
      },
    };
  }

  test("Pin the four support stations of each staged floor hold", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const rest: ReturnType<typeof AutoMovieMotionHumanPose.prepareRest> =
      AutoMovieMotionHumanPose.prepareRest(context, {
        support: {
          type: "world",
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        },
      });
    for (const kind of ["plank", "downwardDog"] as const) {
      const plank: boolean = kind === "plank";
      const posture: IAutoMovieMotionHumanPosture = {
        ...entry,
        pitch: plank ? 68 : 140,
        limbs: {},
        joints: {
          leftUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
          rightUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
          leftLowerArm: [5, 0, 0],
          rightLowerArm: [5, 0, 0],
          leftHand: plank ? [-90, 0, 0] : [-50, 0, 0],
          rightHand: plank ? [-90, 0, 0] : [-50, 0, 0],
          leftToes: plank ? [70, 0, 0] : [0, 0, 0],
          rightToes: plank ? [70, 0, 0] : [0, 0, 0],
          leftUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
          rightUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
          leftFoot: plank ? [0, 0, 0] : [35, 0, 0],
          rightFoot: plank ? [0, 0, 0] : [35, 0, 0],
        },
      };
      const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
        {
          supports: [],
          posture: { ...posture, root: { ...posture.root, y: rest(posture) } },
        },
      );
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        staged.entry.pose,
      );
      const { regions, sockets }: IAutoMovieHumanoidSurfaces.ISurfaces = body.surfaces;
      const params: AutoMovieMotionHumanWorkout.IFloorHold = {
        kind,
        approach: 0.25,
        hold: 2,
        palms: {
          left: station(bones, regions.palmLeft),
          right: station(bones, regions.palmRight),
        },
        feet: {
          left: station(bones, plank ? sockets.toeLeft : sockets.soleLeft),
          right: station(bones, plank ? sockets.toeRight : sockets.soleRight),
        },
      };
      const plan: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanWorkout.floorHold({ ...staged, params });
      assert.ok(nclose(time(plan, "supported"), 0.25) &&
          nclose(time(plan, "held"), 2.25) &&
          nclose(plan.end, 2.25), `${kind} fixed floor hold cue`);
      assert.deepEqual(plan.contacts.map(({ part, kind, socket }) => [
          part,
          kind,
          typeof socket === "object" ? socket.type : socket,
        ]), [
          ["leftHand", "bear", undefined],
          ["rightHand", "bear", undefined],
          ["leftFoot", "plant", plank ? "toe" : "point"],
          ["rightFoot", "plant", plank ? "toe" : "point"],
        ], `${kind} palm and foot modes`);
      assert.ok(plan.contacts.every(
          ({ start, end }) => nclose(start, 0) && nclose(end, 1),
        ), `${kind} supports bear throughout`);
      assert.deepEqual([plan.ends?.kind, plan.interrupts], ["leaning", {}], `${kind} terminal supported pose`);
    }
  });
});

/**
 * Pin the fixed ring hang through both fixture sites.
 *
 * Scenarios:
 *
 * 1. Each hand grips its own ring at 0.5 s and retains it to 1.5 s.
 * 2. The hold and its terminal cut keep both rings under a different film
 *    offset, seed and action tempo.
 * 3. A dead hang uses two sites on the same bar. A zero ring hold refuses.
 *
 */
describe("exercise workout template plan rings", () => {
  const { IDENTITY, time } = workoutTemplatePlanFixtures;

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

  test("Pin the fixed ring hang through both fixture sites", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture: {
          ...entry,
          root: { ...entry.root, y: entry.root.y + 0.2 },
          joints: {
            ...entry.joints,
            leftUpperArm: [170, 0, 0],
            rightUpperArm: [170, 0, 0],
          },
          limbs: {},
        },
        supports: [],
      },
    );
    const props: readonly IAutoMovieMotionHumanProp[] = SIDES.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanProp => {
        const grip: IAutoMovieAffordance = {
          id: "grip",
          kind: "bar",
          extent: null,
          frame: {
            translation: AutoMovieMotionHumanHandFrame.prepareOfPose(
              body, side, "grip",
            )(staged.entry.pose).point,
            rotation: IDENTITY,
            scale: { x: 1, y: 1, z: 1 },
          },
        };
        return {
          subject: `${side}Ring`,
          fixed: true,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          points: {},
          affordances: [grip],
        };
      },
    );
    const params: AutoMovieMotionHumanWorkout.IHang = {
      left: { type: "site", entity: "leftRing", site: "grip" },
      right: { type: "site", entity: "rightRing", site: "grip" },
      approach: 0.5,
      hold: 1,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang> =
      motionActionContext(body, params, {
        pose: staged.entry.pose,
        posture: staged.entry.posture,
        supports: [],
        props,
        offset: 3,
        seed: "rings",
        tempo: 2,
      });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.hangRings(context);
    assert.ok(nclose(time(plan, "supported"), 0.5) &&
        nclose(time(plan, "held"), 1.5) &&
        nclose(plan.end, 1.5), "ring events are fixed and action-local");
    assert.deepEqual(plan.decisive, "supported", "the hang begins at supported");
    for (const side of SIDES) {
      const grip = plan.contacts.find(({ part }) => part === `${side}Hand`);
      assert.deepEqual([grip?.kind, grip?.support], ["grip", { kind: "prop", subject: `${side}Ring`, point: "grip" }], `${side} ring grip`);
      assert.ok(grip !== undefined && nclose(grip.start * plan.end, 0.5) &&
          nclose(grip.end * plan.end, 1.5), `${side} ring window`);
    }
    assert.deepEqual(plan.interrupts.any, [
      {
        window: { start: "held", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ], "terminal cut keeps both grips");
    const bar: IAutoMovieMotionHumanProp = {
      ...props[0]!,
      subject: "bar",
      affordances: props.map(({ subject, affordances }) => ({
        ...affordances![0]!,
        id: subject,
      })),
    };
    const deadHang: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.deadHang(
      motionActionContext<AutoMovieMotionHumanWorkout.IHang>(
        body,
        {
          ...params,
          left: { type: "site", entity: "bar", site: "leftRing" },
          right: { type: "site", entity: "bar", site: "rightRing" },
        },
        {
          pose: staged.entry.pose,
          posture: staged.entry.posture,
          supports: [],
          props: [bar],
        },
      ),
    );
    assert.deepEqual(deadHang.contacts.filter(({ kind }) => kind === "grip").map(
        ({ support }) => support,
      ), [
        { kind: "prop", subject: "bar", point: "leftRing" },
        { kind: "prop", subject: "bar", point: "rightRing" },
      ], "the dead hang retains two grips on one bar");
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWorkout.hangRings({
          ...context,
          params: { ...params, hold: 0 },
        }),
    );
    assert.deepEqual([refused?.kind, refused?.axis], ["parameter", "hold"], "zero ring hold");
  });
});
