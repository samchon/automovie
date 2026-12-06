import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A linked hand follows the partner's current region over an independent
 * walking base.
 *
 * Scenarios:
 *
 * 1. Palm and hand-back bears track a moving palm during an explicit hold,
 *    leave the walking root alone, and release the arm at the named second.
 * 2. A grip rides its rigid socket, closes the fingers and stays active
 *    through the last sample when no release is named.
 * 3. A missing or self partner, reversed window, repeated hand, occupied
 *    hand, bad region, unreachable boundary, phase key or footfall, forearm
 *    effector, spring request and follower role report the blocking axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the walking hold, release and reach refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the walking and linked parts through the public commands, then compares displayed frames through the hold.
 * @evidence contracts/development/testing.md#independent-expectations The partner follows an independently posed mark relative to the travel root. The wrist bound follows from the cosine rule at 30 degrees of elbow flexion.
 */
export async function test_motions_authoring_meeting_link(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext =
    motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    joints: { ...standing.entry.posture.joints, rightLowerArm: [65, 0, 0] },
  };
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture, offset: 3 },
  );
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 1.5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const route: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(entry, { target });
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      { name: "wait", length: 0.2, fixed: true },
      { name: "joined", length: route.duration / 2, fixed: true },
      { name: "midway", length: route.duration / 2, fixed: true },
      { name: "apart", length: 0.4, fixed: true },
    ],
  });
  const open: number = phases.time("joined");
  const close: number = phases.time("apart");
  const middle: number = (open + close) / 2;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(entry, { phases });
  const steps: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.toward(
    entry,
    { phases, target, start: "joined", end: "apart" },
  );
  const footfall: number = steps.events.find(
    ({ name, time }): boolean =>
      name.includes("HeelStrike") &&
      time > open &&
      time < close &&
      Math.abs(time - middle) > 1e-6,
  )!.time;
  const footfallRadius: number =
    Math.min(footfall - open, close - footfall, Math.abs(footfall - middle)) / 2;
  const walk: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    entry,
    { phases, base, parts: [steps] },
  );
  const walkRead: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, walk);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones(["rightUpperArm", "rightHand"]);
  const palm: IAutoMovieVector3 = body.surfaces.regions.palmRight.point;
  const grip: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  const upper: number = AutoMovieEngineBoneIndex.rightUpperArm;
  const wrist: number = AutoMovieEngineBoneIndex.rightHand;
  const preparedEntry: IAutoMovieResolvedBones = bones.map(display(posture));
  const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    preparedEntry[upper]!.worldPosition,
    posture.root,
  );
  const palmMark: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulder, {
    x: -0.09,
    y: -0.3,
    z: 0.18,
  });
  const partnerPose: IAutoMovieMotionHumanPosture = { ...posture, yaw: 180 };
  const partnerPalm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shown(partnerPose, palm),
    partnerPose.root,
  );
  const { upperArm, forearm } = body.measure;
  const maximumWrist: number = Math.sqrt(
    upperArm ** 2 + forearm ** 2 + 2 * upperArm * forearm * Math.cos(Math.PI / 6),
  );

  function walking(t: number): IAutoMovieMotionHumanPosture {
    return walkRead(t, [], undefined, entry.entry.posture);
  }

  function shown(at: IAutoMovieMotionHumanPosture, local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineRigidTransform.preparePoint(
      AutoMovieEngineRigidTransform.bone(
        bones.map(display(at))[AutoMovieEngineBoneIndex.rightHand]!,
      ),
    )(local);
  }

  function linked(
    surface: "palm" | "handBack" | "grip",
    far?: "end" | "middle" | "footfall",
  ) {
    const kind: "bear" | "grip" = surface === "grip" ? "grip" : "bear";
    const local: IAutoMovieVector3 =
      surface === "palm"
        ? palm
        : surface === "handBack"
          ? body.surfaces.regions.handBackRight.point
          : grip;
    const partner: motionActionContext.IPartner = {
      subject: "partner",
      body,
      plan: {
        end: entry.offset + phases.end,
        events: [],
        contacts: [],
        posture(film: number): IAutoMovieMotionHumanPosture {
          const t: number = Math.min(phases.end, Math.max(0, film - entry.offset));
          const at: IAutoMovieMotionHumanPosture = walking(t);
          const ratio: number = Math.min(1, Math.max(0, (t - open) / (close - open)));
          const tail: number = kind === "grip"
            ? 0.012 * Math.max(0, (t - close) / (phases.end - close))
            : 0;
          const wave: number = Math.sin(Math.PI * ratio);
          const spike: number =
            far === "footfall"
              ? Math.max(0, 1 - Math.abs(t - footfall) / footfallRadius)
              : far === "end"
                ? ratio
                : far === "middle"
                  ? wave
                  : 0;
          const deflect: number = 0.015 * wave + tail + 3 * spike;
          const site: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            at.root, { ...palmMark, x: palmMark.x + deflect },
          );
          return {
            ...partnerPose,
            root: AutoMovieEngineVector3.subtract(site, partnerPalm),
          };
        },
      },
    };
    const context: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(
        motionActionContext(
          body,
          {},
          {
            posture,
            offset: entry.offset,
            partners: [partner],
          },
        ),
        [base, steps],
      );
    const props: IAutoMovieMotionHumanMeeting.ILink<
      "wait" | "joined" | "midway" | "apart" | "start" | "end"
    > = {
      phases,
      partner: partner.subject,
      holds: [
        {
          effector: surface === "palm"
            ? { type: "hand", side: "right" }
            : { type: "hand", side: "right", surface },
          on: { type: "site", site: "palmRight" },
          kind,
        },
      ],
      role: "lead",
      start: "joined",
      ...(kind === "bear" ? { end: "apart" } : {}),
    };
    return { context, props, partner, local };
  }

  const bear = linked("palm");
  const grasp = linked("grip");
  for (const { context, props, partner, local } of [
    bear,
    linked("handBack"),
    grasp,
  ]) {
    const hold: IAutoMovieMotionHumanMeeting.ILinkHold = props.holds[0]!;
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanMeeting.link(context, props);
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts: [steps, part],
      });
    const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const inputs = motion.inputs.map(({ target }) =>
      AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    );
    function read(t: number): IAutoMovieMotionHumanPosture {
      return sample(
        t,
        inputs.map((frame) => frame(t)),
        undefined,
        entry.entry.posture,
      );
    }
    const last: number = hold.kind === "bear" ? close : phases.end;
    const row = part.contacts[0];
    TestValidator.predicate(
      `${hold.kind} records its window and receiving region`,
      part.contacts.length === 1 && row?.kind === hold.kind &&
        row.part === "rightHand" &&
        row.support.kind === "person" && row.support.subject === partner.subject &&
        row.support.region === "palmRight" &&
        nclose(row.start, open / phases.end, 1e-12) &&
        nclose(row.end, last / phases.end, 1e-12),
    );
    const samples: number[] = Array.from(
      { length: 16 },
      (_, index: number): number => open + ((last - open) * index) / 16,
    );
    for (const t of [middle, ...samples, middle]) {
      const at: IAutoMovieMotionHumanPosture = read(t);
      const site: IAutoMovieVector3 = shown(
        partner.plan.posture(entry.offset + t),
        palm,
      );
      TestValidator.predicate(
        `${hold.kind} holds the displayed point at ${t} s`,
        AutoMovieEngineVector3.distance(shown(at, local), site) <=
          AutoMovieEngineFilmTolerance.SITE,
      );
      const displayed: IAutoMovieResolvedBones = bones.map(display(at));
      TestValidator.predicate(
        `${hold.kind} keeps the wrist inside the measured reach at ${t} s`,
        AutoMovieEngineVector3.distance(
          displayed[upper]!.worldPosition, displayed[wrist]!.worldPosition,
        ) <= maximumWrist + AutoMovieEngineFilmTolerance.REFINEMENT,
      );
      TestValidator.predicate(
        `${hold.kind} does not redirect the walking root at ${t} s`,
        vclose(at.root, walking(t).root, 1e-12),
      );
    }
    TestValidator.predicate(
      "the base walks while the hold takes the arm",
      Math.abs(walking(middle).root.z - walking(open).root.z) > 0.1 &&
        AutoMovieEngineVector3.distance(
          shown(walking(middle), local),
          shown(partner.plan.posture(entry.offset + middle), palm),
        ) > AutoMovieEngineFilmTolerance.SITE,
    );
    if (hold.kind === "bear")
      TestValidator.predicate("the explicit release returns the underlying hand",
        vclose(shown(read(close), local), shown(walking(close), local), 1e-12));
    else {
      TestValidator.predicate(
        "the grip's digits close during the hold",
        (read(middle).joints.rightIndexProximal?.[0] ?? 0) >
          (walking(middle).joints.rightIndexProximal?.[0] ?? 0),
      );
      TestValidator.predicate(
        "an omitted release keeps the grip on the final sample",
        AutoMovieEngineVector3.distance(
          shown(read(phases.end), local),
          shown(partner.plan.posture(entry.offset + phases.end), palm),
        ) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
  }

  const first: IAutoMovieMotionHumanMeeting.ILinkHold = bear.props.holds[0]!;
  const far = linked("palm", "end");
  const spike = linked("palm", "middle");
  const stride = linked("palm", "footfall");
  function refused(
    name: string,
    kind: AutoMovieMotionHumanRefusal["kind"],
    axis: string,
    change: Partial<typeof bear.props>,
    context: IAutoMovieMotionHumanActionContext = bear.context,
  ): void {
    const result: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanMeeting.link(context, { ...bear.props, ...change }),
    );
    TestValidator.predicate(
      name,
      result?.kind === kind && result.axis === axis,
    );
  }
  refused("missing partner", "participant", "partner", { partner: "absent" });
  refused("self partner", "participant", "partner", {
    partner: bear.context.subject,
  });
  refused("reversed hold", "parameter", "end", {
    start: "apart",
    end: "joined",
  });
  refused("no holds", "parameter", "holds", { holds: [] });
  refused("duplicated hand", "parameter", "holds[1].effector", {
    holds: [first, first],
  });
  refused(
    "occupied hand",
    "affordance",
    "holds[0].effector",
    {},
    {
      ...bear.context,
      entry: { ...bear.context.entry, holds: { right: "cup" } },
    },
  );
  refused("missing region", "affordance", "holds[0].on.site", {
    holds: [{ ...first, on: { type: "site", site: "missing" } }],
  });
  refused(
    "receiving site belongs to the partner",
    "parameter",
    "holds[0].on.entity",
    {
      holds: [{ ...first, on: { ...first.on, entity: "someone else" } }],
    },
  );
  refused(
    "a wrist region carried by the forearm needs a segment constraint",
    "parameter",
    "holds[0].effector.surface",
    {
      holds: [
        {
          ...first,
          effector: { type: "hand", side: "right", surface: "wrist" },
        },
      ],
    },
  );
  refused("unreachable at release", "reach", "holds[0]", {}, far.context);
  refused(
    "unreachable at the interior key",
    "reach",
    "holds[0]",
    {},
    spike.context,
  );
  refused(
    "unreachable on a heel strike between phase keys",
    "reach",
    "holds[0]",
    {},
    stride.context,
  );
  refused(
    "forearm bearing needs an anchored stationary partner",
    "participant",
    "anchor",
    {
      holds: [{ ...first, effector: { type: "forearm", side: "right" } }],
    },
  );
  refused("following needs the leader's step schedule", "parameter", "role", {
    role: "follow",
  });
  refused("a spring needs a coupled gait", "parameter", "compliance", {
    compliance: { delay: 0.125, frequency: 2, damping: 1 },
  });
}
