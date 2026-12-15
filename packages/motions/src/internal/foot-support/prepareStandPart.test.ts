import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuditContact,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSecondary } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanPerformance } from "../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { measureHumanAuditFootContact } from "../floor-contact-audit/measureHumanAuditFootContact";
import { measureHumanAuditPlantedTravel } from "../floor-contact-audit/measureHumanAuditPlantedTravel";
import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { humanVerdictAuditAction } from "../human-motion-verdict/humanVerdictAuditAction";
import { prepareStand } from "../locomotion/prepareStand";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareStandPart } from "./prepareStandPart";

test("a standing hold keeps both named bearing sites above the prop origin", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const left: IAutoMovieMotionHumanContactWindowPropSupport =
    { kind: "prop", subject: "platform", point: "left" };
  const right: IAutoMovieMotionHumanContactWindowPropSupport =
    { ...left, point: "right" };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams> =
    motionActionContext<IAutoMovieMotionHumanStand.IParams>(body, {}, {
      at: { x: 0, y: 0.4, z: 0 },
      props: [{
        subject: "platform",
        fixed: true,
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        points: {
          left: { point: { x: 0.1, y: 0.4, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
          right: { point: { x: -0.1, y: 0.4, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        },
      }],
      supports: [
        { part: "leftFoot", kind: "plant", support: left },
        { part: "rightFoot", kind: "plant", support: right },
      ],
    });
  const part: IAutoMovieMotionHumanPreparedPart =
    requireMotionValue(prepareStandPart(context, { end: 1 }));
  const base: IAutoMovieMotionHumanActionPlan =
    requireMotionValue(prepareStand(context)(1));
  for (const plan of [part, base]) {
    assert.deepEqual(plan.contacts[0]?.support, left);
    assert.deepEqual(plan.contacts[1]?.support, right);
  }
});

test("the SDK walk settles into a planted stand under palms together and breathing", async (): Promise<void> => {
  // Keep subject a's chain through the affected stand, before the handshake.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1 },
      anchor: "wait",
    })
    .until({ type: "share", ratio: 0.5 })
    .play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 0.5 } },
      anchor: "close",
    })
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1.5 },
      anchor: "ready",
    })
    .over(
      (overlay: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
        overlay.play({
          name: "gesture",
          template: AutoMovieMotionHumanEveryday.gesture,
          params: { kind: "palmsTogether" },
          anchor: "palms",
        }),
    );
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "sdk-compose",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: chain.node,
      layers: {
        a: [
          {
            type: "wholeFilm",
            layer: requireMotionValue(AutoMovieMotionHumanSecondary.breath()),
          },
        ],
      },
    });
  assert.deepEqual(take.errors, []);
  const spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[] =
    take.segments("a").map(humanVerdictAuditAction);
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: take.end,
    bones: take.bones.bind(take),
    segments: (subject: string): readonly IAutoMovieMotionHumanAuditMotion.ISpan[] =>
      subject === "a" ? spans : [],
  };
  const rate: number = 24;
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, "a");
  // #5018 reported a loose plant at 1.13 s and slip at 1.79 s.
  const plant: IAutoMovieMotionHumanAuditMotion.IWindow | undefined =
    windows.find(
      (window: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        window.action === "stand" &&
        window.contact.part === "leftFoot" &&
        window.contact.kind === "plant" &&
        window.start <= 27 / rate &&
        window.end >= 43 / rate,
    );
  const contact: IAutoMovieMotionHumanAuditContact.IResult =
    measureHumanAuditFootContact(motion, "a", body, rate);
  const slip: IAutoMovieMotionHumanAuditMeasure = measureHumanAuditPlantedTravel(
    "slip",
    motion,
    "a",
    body,
    rate,
  );
  assert.ok(plant, JSON.stringify(windows));
  assert.ok(contact.loose.value <= 0.05, JSON.stringify(contact.loose));
  assert.ok(slip.value <= 0.005, JSON.stringify(slip));
});
