import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO as ORIGIN } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

/**
 * Pin the bilateral apparatus hold on its own clock.
 *
 * Scenarios:
 *
 * 1. Bar and still rings declare two grips. Pommel declares two palms and
 *    beam declares two feet. Each contact uses its own staged fixture site.
 * 2. The supports open at 0.5 s and hold to 1.5 s. Film offset, tempo and seed
 *    leave those cues fixed. Bar, rings and beam admit only terminal cuts.
 * 3. A bar plan can be read in either order without rereading its hold cue.
 * 4. Zero approach, zero hold and a site on the performer refuse before fit.
 */
export async function test_motions_exercise_apparatus_hold_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const row of ROWS) {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IHold> =
      occurrence(body, row.apparatus);
    let timingReads: number = 0;
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanApparatus.hold({
        ...context,
        params: {
          ...context.params,
          get hold(): number {
            ++timingReads;
            return 1;
          },
        },
      });
    const replay: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanApparatus.hold(
        occurrence(body, row.apparatus, { seed: "other", offset: 3, tempo: 2 }),
      );
    for (const motion of [plan, replay]) {
      TestValidator.equals(
        `${row.apparatus} events`,
        motion.events.map(({ name }) => name),
        ["supported", "held"],
      );
      TestValidator.predicate(
        `${row.apparatus} action-local seconds`,
        nclose(motion.end, 1.5) &&
          nclose(motion.events[0]!.time, 0.5) &&
          nclose(motion.events[1]!.time, 1.5),
      );
      TestValidator.equals(
        `${row.apparatus} decisive contact`,
        motion.decisive,
        "supported",
      );
      TestValidator.equals(
        `${row.apparatus} recorded flights`,
        motion.flights,
        0,
      );
      const sites: readonly IAutoMovieMotionHumanPreparedContact[] =
        motion.contacts.filter(({ support }) => support.kind === "prop");
      TestValidator.equals(`${row.apparatus} support count`, sites.length, 2);
      for (const [index, side] of SIDES.entries()) {
        const contact: IAutoMovieMotionHumanPreparedContact | undefined =
          sites.find(({ part }) => part === row.parts[index]);
        TestValidator.equals(
          `${row.apparatus} ${side} contact`,
          contact?.kind,
          row.kind,
        );
        TestValidator.equals(
          `${row.apparatus} ${side} fixture`,
          contact?.support,
          {
            kind: "prop",
            subject: row.apparatus === "rings" && side === "right"
              ? "rightRing"
              : row.apparatus,
            point: side,
          },
        );
        TestValidator.predicate(
          `${row.apparatus} ${side} window`,
          contact !== undefined &&
            nclose(contact.start, 1 / 3) &&
            nclose(contact.end, 1),
        );
      }
      TestValidator.equals(
        `${row.apparatus} cut`,
        motion.interrupts,
        row.keep === undefined
          ? {}
          : {
              any: [
                {
                  window: { start: "held", end: 1 },
                  kind: "inertialize",
                  entry: 0,
                  keep: [row.keep],
                },
              ],
            },
      );
    }

    if (row.apparatus === "bar") {
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const first: IAutoMovieMotionHumanPosture = read(
        0.75,
        [],
        undefined,
        context.entry.posture,
      );
      read(1.25, [], undefined, context.entry.posture);
      const again: IAutoMovieMotionHumanPosture = read(
        0.75,
        [],
        undefined,
        context.entry.posture,
      );
      TestValidator.predicate(
        "bar root replays after a later read",
        vclose(first.root, again.root),
      );
      TestValidator.equals("one fixed hold input read", timingReads, 1);
    }
  }

  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IHold> =
    occurrence(body, "bar");
  for (const [props, axis] of [
    [{ approach: 0 }, "approach"],
    [{ hold: 0 }, "hold"],
    [
      { left: { type: "site", entity: context.subject, site: "palmLeft" } },
      "stances[0].holds[0].target",
    ],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanApparatus.hold({
          ...context,
          params: { ...context.params, ...props },
        }),
    );
    TestValidator.equals(
      `${axis} refusal`,
      [refusal?.kind, refusal?.axis],
      ["parameter", axis],
    );
  }
}

/** Expected contact mode and continuation for one apparatus. */
interface IRow {
  apparatus: AutoMovieMotionHumanApparatus.Apparatus;
  parts: readonly IAutoMovieMotionHumanPreparedContact["part"][];
  kind: IAutoMovieMotionHumanPreparedContact["kind"];
  keep?: "grip" | "stanceFoot";
}

/** The four fixture choices and the parts they support. */
const ROWS: readonly IRow[] = [
  {
    apparatus: "bar",
    parts: ["leftHand", "rightHand"],
    kind: "grip",
    keep: "grip",
  },
  {
    apparatus: "rings",
    parts: ["leftHand", "rightHand"],
    kind: "grip",
    keep: "grip",
  },
  { apparatus: "pommel", parts: ["leftHand", "rightHand"], kind: "plant" },
  {
    apparatus: "beam",
    parts: ["leftFoot", "rightFoot"],
    kind: "plant",
    keep: "stanceFoot",
  },
];

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UNIT_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

/** Stage the apparatus around an entry already close to its support pose. */
function occurrence(
  body: IAutoMovieMotionHumanBody,
  apparatus: AutoMovieMotionHumanApparatus.Apparatus,
  options: Pick<motionActionContext.IOptions, "seed" | "offset" | "tempo"> = {},
): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IHold> {
  const overhead: boolean = apparatus === "bar" || apparatus === "rings";
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        ...entry,
        root: { ...entry.root, y: entry.root.y + 0.2 },
        joints: overhead
          ? {
              ...entry.joints,
              leftUpperArm: [170, 0, 0],
              rightUpperArm: [170, 0, 0],
            }
          : entry.joints,
        limbs: {},
      },
      supports: [],
    },
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    staged.entry.pose,
  );
  const sites: IAutoMovieAffordance[] = SIDES.map((side): IAutoMovieAffordance => ({
    id: side,
    kind: overhead ? "bar" : "surface",
    extent: null,
    frame: {
      translation:
        apparatus === "beam"
          ? bones[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldPosition
          : AutoMovieMotionHumanHandFrame.prepareOfPose(
              body,
              side,
              overhead ? "grip" : "palm",
            )(staged.entry.pose).point,
      rotation: IDENTITY,
      scale: UNIT_SCALE,
    },
  }));
  const left: AutoMovieMotionHumanApparatus.ISite = {
    type: "site",
    entity: apparatus,
    site: "left",
  };
  const right: AutoMovieMotionHumanApparatus.ISite = {
    type: "site",
    entity: apparatus === "rings" ? "rightRing" : apparatus,
    site: "right",
  };
  const fixture: IAutoMovieMotionHumanProp = {
    subject: apparatus,
    fixed: true,
    frame: { position: ORIGIN, rotation: IDENTITY },
    points: {},
    affordances: apparatus === "rings" ? sites.slice(0, 1) : sites,
  };
  const props: readonly IAutoMovieMotionHumanProp[] =
    apparatus === "rings"
      ? [
          fixture,
          { ...fixture, subject: right.entity, affordances: sites.slice(1) },
        ]
      : [fixture];
  return motionActionContext(
    body,
    { apparatus, left, right, approach: 0.5, hold: 1 },
    {
      ...options,
      posture: staged.entry.posture,
      pose: staged.entry.pose,
      supports: [],
      props,
    },
  );
}
