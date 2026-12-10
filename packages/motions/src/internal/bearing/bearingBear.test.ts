import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bearingBear } from "./bearingBear";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../test/motions/captureRefusal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

const SEAT = { type: "site", entity: "chair", site: "seat" } as const;

async function scene() {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.5,
    hold: 0.5,
    release: 0.5,
  });
  return { context, phases };
}

test("holds an open-ended seat window from its start to the action's end", async () => {
  const { context, phases } = await scene();
  const part = bearingBear(context, { effector: { type: "pelvis" }, target: SEAT, phases, start: "contact" });
  // The bearing writes no channel of its own.
  assert.deepEqual(part.tracks, []);
  const start: number = phases.time("contact");
  assert.deepEqual(part.contacts, [
    {
      part: "seat",
      kind: "seat",
      start: start / phases.end,
      end: 1,
      support: { kind: "prop", subject: "chair", point: "seat", carries: false },
    },
  ]);
  assert.deepEqual(part.claims, [
    {
      entity: "chair",
      site: "seat",
      role: "seat",
      holder: { entity: "a", effector: "pelvis" },
      start,
      end: Infinity,
    },
  ]);
});

test("closes a bounded window and its claim at the end instant, with a load", async () => {
  const { context, phases } = await scene();
  const part = bearingBear(context, {
    effector: { type: "back" },
    target: { type: "site", entity: "wall", site: "face" },
    phases,
    start: "contact",
    end: "release",
    load: { type: "segments", segments: ["spine"], share: 0 },
  });
  const [contact] = part.contacts;
  assert.equal(contact!.end, phases.time("release") / phases.end);
  assert.equal(contact!.load, 0);
  assert.equal(part.claims[0]!.end, phases.time("release"));
  assert.equal(part.claims[0]!.holder.effector, "back");
});

test("claims nothing on a target without a site", async () => {
  const { context, phases } = await scene();
  const part = bearingBear(context, { effector: { type: "back" }, target: { type: "root", entity: "wall" }, phases, start: "contact" });
  assert.deepEqual(part.claims, []);
  assert.deepEqual(part.contacts[0]!.support, { kind: "prop", subject: "wall", carries: false });
});

test("refuses a bounded bearing that replaces every support", async () => {
  const { context, phases } = await scene();
  const feet = [
    { type: "foot", side: "left" },
    { type: "foot", side: "right" },
  ] as const;
  assert.throws(
    () => bearingBear(context, { effector: { type: "pelvis" }, target: SEAT, phases, start: "contact", end: "release", replaces: feet }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.kind === "base" && error.axis === "replaces",
  );
  // Kept past the action, the bearing becomes the base.
  assert.doesNotThrow(() => bearingBear(context, { effector: { type: "pelvis" }, target: SEAT, phases, start: "contact", replaces: feet }));
  // A support it does not replace still holds the body.
  assert.doesNotThrow(() =>
    bearingBear(context, { effector: { type: "pelvis" }, target: SEAT, phases, start: "contact", end: "release", replaces: [feet[0]] }),
  );
});

test("refuses a hand shape or a hand alignment on a part that is not a hand", async () => {
  const { context, phases } = await scene();
  for (const [axis, more] of [
    ["shape", { shape: "bridge" }],
    ["align", { align: "frame" }],
  ] as const)
    assert.throws(
      () => bearingBear(context, { effector: { type: "pelvis" }, target: SEAT, phases, start: "contact", ...more }),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === axis,
      `a pelvis given ${axis} is refused on it`,
    );
});

test("carries a hand's reach margin and recourse into its arm and refuses them where no arm bears", async () => {
  const { context, phases } = await scene();
  const shoulder: IAutoMovieVector3 = context.body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const ahead = (z: number): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position: { x: shoulder.x, y: shoulder.y, z: shoulder.z + z }, rotation: AutoMovieEngineQuaternion.identity() },
  });
  const WHOLE: IAutoMovieMotionGoal.IMargin = { type: "share", share: 1 };
  const reach = (margin: IAutoMovieMotionGoal.IMargin | undefined): number =>
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: ahead(0.3),
      ...(margin === undefined ? {} : { margin }),
    })(0).reach;
  // A surface straight ahead, between the default margin's reach and the whole arm's.
  const target: IAutoMovieMotionFrameTarget = ahead((reach(undefined) + reach(WHOLE)) / 2);
  const slack = (margin: IAutoMovieMotionGoal.IMargin | undefined): number =>
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target,
      ...(margin === undefined ? {} : { margin }),
    })(0).slack;
  assert.ok(slack(undefined) < 0 && slack(WHOLE) > 0, "the surface lies past the default margin and within the arm");
  const hand = { type: "hand", side: "right" } as const;
  const bear = (more: Pick<IAutoMovieMotionHumanBearing.IBear, "margin" | "recourse">) => () =>
    bearingBear(context, { effector: hand, target, phases, start: "contact", end: "release", ...more });
  // With no recourse the default margin refuses the surface, and the whole arm reaches it.
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, bear({ recourse: [] }));
  assert.equal(refusal?.kind, "reach");
  assert.doesNotThrow(bear({ recourse: [], margin: WHOLE }));
  // A lean closes what the margin leaves.
  assert.doesNotThrow(bear({ recourse: ["lean"] }));
  for (const effector of [{ type: "pelvis" }, { type: "foot", side: "left" }] as const)
    for (const [axis, more] of [
      ["margin", { margin: WHOLE }],
      ["elbow", { elbow: { type: "preset", preset: "front" } }],
      ["recourse", { recourse: [] }],
    ] as const)
      assert.throws(
        () => bearingBear(context, { effector, target: SEAT, phases, start: "contact", ...more }),
        (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === axis,
        `a ${effector.type} given ${axis} is refused on it`,
      );
});
