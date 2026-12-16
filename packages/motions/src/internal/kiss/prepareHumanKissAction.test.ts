import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHandFrame } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareMotionMeeting } from "../meeting-timing/prepareMotionMeeting";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { prepareHumanKissAction } from "./prepareHumanKissAction";

/** How far the partner stands ahead of the kisser, metres. */
const AHEAD: number = 0.6;

/**
 * A kiss on the forehead of a partner facing the kisser `ahead` metres away,
 * the partner standing `drop` metres lower, as on the floor below a step, or
 * higher for a negative `drop`.
 */
async function kiss(drop: number, ahead: number = AHEAD): Promise<{
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>;
  act: ReturnType<typeof prepareHumanKissAction>;
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
    at: { x: 0, y: 0, z: ahead },
    yaw: 180,
  }).entry.posture;
  const partner: IAutoMovieMotionHumanPosture = {
    ...standing,
    root: { ...standing.root, y: standing.root.y - drop },
  };
  const context = motionActionContext<IAutoMovieMotionHumanKiss.IParams>(
    body,
    { partner: "b", region: "forehead" },
    { partners: [{ subject: "b", body, plan: { end: 4, events: [], contacts: [], posture: () => partner } }] },
  );
  return { context, act: prepareHumanKissAction(context) };
}

/**
 * How far the kisser's left knee has bent further and its left ankle has
 * flexed further than at entry when the lips meet, degrees.
 */
function legs(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  act: Exclude<ReturnType<typeof prepareHumanKissAction>["value"], null>,
): { knee: number; ankle: number } {
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(context.body, requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, act)));
  const { joints } = read(act.phases.time("contact"), [], undefined, context.entry.posture);
  const entry = context.entry.posture.joints;
  return {
    knee: joints.leftLowerLeg![0] - entry.leftLowerLeg![0],
    ankle: joints.leftFoot![0] - entry.leftFoot![0],
  };
}

/** The kiss's head part as the head command writes it with no recourse. */
function unaided(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  act: Exclude<ReturnType<typeof prepareHumanKissAction>["value"], null>,
): ReturnType<typeof AutoMovieMotionHumanTrunk.head> {
  return AutoMovieMotionHumanTrunk.head(context, {
    phases: act.phases,
    goal: {
      effector: { type: "head", point: "mouth" },
      target: { type: "site", entity: "b", site: "forehead" },
      align: "contact",
    },
    start: "start",
    time: "contact",
    holdEnd: "part",
    end: "end",
    lean: true,
  });
}

test("sinks the knees to a forehead below what the lean, spine and neck reach", async () => {
  // At 0.35 m down on the realistic rig, the head command alone leaves the
  // mouth short at contact; the kiss closes the miss on its knees.
  const { context, act: result } = await kiss(0.35);
  const act = requireMotionValue(result);
  const direct: ReturnType<typeof unaided> = unaided(context, act);
  const { knee, ankle }: ReturnType<typeof legs> = legs(context, act);
  assert.equal(direct.success, false, `0.35 m drop: knee ${knee}, ankle ${ankle}`);
  const miss: ReturnType<typeof readMotionFinding> = readMotionFinding(direct);
  assert.equal(miss.axis, "goal.target");
  assert.ok(miss.reason.includes("the spine and the neck bring the head point no nearer"));
  // The knees sink; the heels stay down.
  assert.ok(knee > 5 && ankle > 0, `knee ${knee}, ankle ${ankle}`);
});

test("closes the extra height of a knee sink below the admitted lean", async (): Promise<void> => {
  // The 25 cm lean is admitted without recourse on the realistic rig. The
  // lower command adds up to 12 cm to that drop with both feet planted.
  const lower: Awaited<ReturnType<typeof kiss>> = await kiss(0.25 + 0.12);
  const act: NonNullable<typeof lower.act.value> = requireMotionValue(lower.act);
  const direct: ReturnType<typeof unaided> = unaided(lower.context, act);
  const { knee, ankle }: ReturnType<typeof legs> = legs(lower.context, act);
  assert.equal(direct.success, false, `knee ${knee}, ankle ${ankle}`);
  const miss: ReturnType<typeof readMotionFinding> = readMotionFinding(direct);
  assert.equal(miss.axis, "goal.target");
  assert.ok(miss.reason.includes("the spine and the neck bring the head point no nearer"));
  assert.ok(knee > 5 && ankle > 0, `knee ${knee}, ankle ${ankle}`);
});

test("sinks the knees to clear head collider overlap when the unaided lean collides", async (): Promise<void> => {
  // At 0.32 m down, standing-height leaning brings the mouth to the forehead
  // but angles the skull into the partner's head; sinking the knees clears it.
  const lower: Awaited<ReturnType<typeof kiss>> = await kiss(0.32);
  const act: NonNullable<typeof lower.act.value> = requireMotionValue(lower.act);
  const direct: ReturnType<typeof unaided> = unaided(lower.context, act);
  const { knee, ankle }: ReturnType<typeof legs> = legs(lower.context, act);
  assert.equal(direct.success, false, `0.32 m drop: knee ${knee}, ankle ${ankle}`);
  const miss: ReturnType<typeof readMotionFinding> = readMotionFinding(direct);
  assert.equal(miss.axis, "goal.target");
  assert.ok(miss.reason.includes("head colliders still overlap"));
  assert.ok(knee > 5 && ankle > 0, `knee ${knee}, ankle ${ankle}`);
});

test("keeps a forehead the lean reaches exactly as the head command alone writes it", async () => {
  const { context, act: result } = await kiss(0.2);
  const act = requireMotionValue(result);
  assert.deepEqual(act.parts[0], requireMotionValue(unaided(context, act)));
});

test("rises on the heels to a forehead above what the lean, spine and neck reach", async () => {
  // A partner 2 cm higher and 0.55 m ahead: the forehead sits above the
  // standing mouth, out of the head command's reach; the kiss closes the miss
  // on its toes.
  const { context, act: result } = await kiss(-0.02, 0.55);
  const act = requireMotionValue(result);
  const miss: ReturnType<typeof readMotionFinding> = readMotionFinding(unaided(context, act));
  assert.equal(miss.axis, "goal.target");
  assert.ok(miss.reason.includes("the spine and the neck bring the head point no nearer"));
  // The heels rise; the knees keep their entry bend.
  const { knee, ankle } = legs(context, act);
  assert.ok(Math.abs(knee) < 0.1 && ankle < -10, `knee ${knee}, ankle ${ankle}`);
});

test("meets the presented back of the hand on the shared frame at the shared second in either role", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(body);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> = motionActionContext.prepareDisplay(body);
  // The kisser bows from the hips onto the presenter's chest band, so the hips
  // stand farther from the presenter's shoulder than that bow's floor radius,
  // and the presented arm spans the rest: at 1 m apart both hold.
  const postures: Readonly<Record<IAutoMovieMotionHumanKiss.HandRole, IAutoMovieMotionHumanPosture>> = {
    kisser: stand({ x: 0, y: 0, z: 0 }, 0),
    presenter: stand({ x: 0, y: 0, z: 1 }, 180),
  };
  function role(name: IAutoMovieMotionHumanKiss.HandRole, subject: string): IAutoMovieMotionMeetingRole {
    const posture: IAutoMovieMotionHumanPosture = postures[name];
    const { pose, bones }: motionActionContext.IDisplay = display(posture);
    return { name, subject, body, posture, bones, entry: { posture, pose } };
  }
  const roles: IAutoMovieMotionMeetingRole[] = [role("kisser", "a"), role("presenter", "b")];
  function context(
    subject: string,
    handRole: IAutoMovieMotionHumanKiss.HandRole,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams> {
    return motionActionContext<IAutoMovieMotionHumanKiss.IParams>(
      body,
      { partner: handRole === "kisser" ? "b" : "a", region: "handBackRight", handRole },
      {
        subject,
        posture: postures[handRole],
        meeting: (
          kind: IAutoMovieMotionMeetingKind,
          _role: string,
          _partner?: unknown,
          window?: IAutoMovieMotionMeeting.IWindow,
        ): IAutoMovieMotionMeeting.IResult => prepareMotionMeeting(kind)(roles, { start: 0 }, window),
      },
    );
  }
  const kisser = context("a", "kisser");
  const presenter = context("b", "presenter");
  const shared: IAutoMovieMotionHumanMeeting.IShared = requireMotionValue(AutoMovieMotionHumanMeeting.share(presenter, {
    kind: "kissHand",
    roles: [{ name: "kisser", subject: "a", side: "right" }, { name: "presenter", subject: "b", side: "right" }],
    hold: HUMAN_KISS_HOLD,
  }));
  const kiss = requireMotionValue(prepareHumanKissAction(kisser));
  const presented = requireMotionValue(prepareHumanKissAction(presenter));
  for (const act of [kiss, presented]) {
    assert.equal(act.decisive, "contact");
    assert.ok(nclose(act.phases.time("contact"), shared.time, 1e-9), `contact ${act.phases.time("contact")} s`);
  }
  // The presenter's back of the hand and the kisser's mouth each lie on their
  // role's frame through the dwell.
  const back = AutoMovieMotionHumanHandFrame.prepareOf(body, "right", "handBack", "flat");
  const mouth: IAutoMovieMotionHumanBody["surfaces"]["regions"]["mouth"] = body.surfaces.regions.mouth;
  const lips = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(mouth);
  for (const [name, own, act, effector] of [
    ["presenter", presenter, presented, (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => back(bones).point],
    ["kisser", kisser, kiss, (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => lips(bones[AutoMovieCoreBoneIndex[mouth.bone]]!)],
  ] as const) {
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> = AutoMovieMotionHumanEvaluator.prepareRead(
      body,
      requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(own, act)),
    );
    for (const t of [act.phases.time("contact"), act.phases.time("part")]) {
      const point: IAutoMovieVector3 = effector(display(read(t, [], undefined, own.entry.posture)).bones);
      const gap: number = AutoMovieCoreVector3.distance(point, shared.frames[name]!.position);
      assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${gap} m off the ${name}'s frame at ${t} s`);
    }
  }
});

test("refuses either hand kiss role on a region other than the back of a hand", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const handRole of ["kisser", "presenter"] as const) {
    const act: ReturnType<typeof prepareHumanKissAction> = prepareHumanKissAction(
      motionActionContext<IAutoMovieMotionHumanKiss.IParams>(body, { partner: "b", region: "cheekLeft", handRole }, { offset: 2 }),
    );
    assert.equal(act.value, null, handRole);
    const error: ReturnType<typeof readMotionFinding> = readMotionFinding(act);
    assert.deepEqual(
      [error.kind, error.axis, error.value, error.location?.filmTime, error.feasible],
      ["parameter", "region", "cheekLeft", 2, { kind: "alternatives", values: ["handBackLeft", "handBackRight"] }],
      handRole,
    );
  }
});

test("refuses a forehead no lean, sink or rise brings the lips to on the kiss's region", async () => {
  // A partner 1.3 m ahead: the head command's miss is the kiss's region out of
  // reach, which the author repairs where the partner stands.
  const { act } = await kiss(0, 1.3);
  const error = readMotionFinding(act);
  assert.equal(error.kind, "reach");
  assert.equal(error.axis, "region");
  assert.equal(error.value, "forehead");
  assert.ok(error.reason.includes("the spine and the neck bring the head point no nearer"));
});
