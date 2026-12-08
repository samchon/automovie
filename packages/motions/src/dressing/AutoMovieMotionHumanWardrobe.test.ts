import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanDressing,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
  AutoMovieMotionHumanWardrobe,
} from "../index";
import { ORIGIN } from "../internal/reference-frames/ORIGIN";
import { ZERO } from "../internal/reference-frames/ZERO";
import {
  assertTakeClean,
} from "../internal/test/motions/authoring/assertTakeClean";
import {
  footwearEntryFixture,
} from "../internal/test/motions/authoring/footwearEntryFixture";
import {
  wardrobeTemplatePlanFixtures,
} from "../internal/test/motions/authoring/wardrobeTemplatePlanFixtures";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { preparedMotion } from "../internal/test/motions/preparedMotion";
import {
  syntheticHumanPlan,
} from "../internal/test/motions/synthetic/syntheticHumanPlan";
import { testAffordance } from "../internal/test/motions/testAffordance";

/**
 * Buttoning and zipping place the pinch, drive and release on one clock.
 *
 * Scenarios:
 *
 * 1. The default closes a button and `open` takes it back through the hole.
 * 2. A zip opens to its upper stop and closes to its lower stop. An explicit
 *    travel ends partway along the same slider.
 * 3. Each take keeps the declared pinch for the 0.45 s stroke, releases at
 *    the decisive event, and passes the take verdicts.
 */
describe("dressing fasten take", () => {
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  const FIXTURE: string = "fastener";

  const STROKE: number = 0.026;

  const RADIUS: number = 0.004;

  const DURATION: number = 0.45;

  interface ICase {
    name: "button" | "zip";
    direction?: "open" | "close";
    from: number;
    to: number;
    travel?: number;
  }

  /** A bent arm gives the fixture room for the straight stroke. */
  function readyHand(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    const phases: IAutoMovieMotionHumanPhases<"start" | "ready" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "ready", length: 1, fixed: true, event: false }],
      });
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanPose.keys(context, {
          phases,
          channels: ["rightArm", "rightHand"],
          keys: [
            { time: "start", posture },
            {
              time: "end",
              posture: {
                ...posture,
                joints: {
                  ...posture.joints,
                  rightUpperArm: [35, 22, 0],
                  rightLowerArm: [75, 0, 0],
                  rightIndexProximal: [60, 0, 0],
                  rightIndexIntermediate: [70, 0, 0],
                  rightIndexDistal: [30, 0, 0],
                  rightThumbProximal: [30, 0, 0],
                  rightThumbDistal: [25, 0, 0],
                },
              },
            },
          ],
        }),
      ],
    });
  }

  /** Stage the button or pull beside the ready hand. */
  function fixture(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    row: ICase,
  ): IAutoMovieMotionHumanProp {
    const thumb: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "thumbPad")(
        pose,
      );
    const index: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad")(
        pose,
      );
    const middle: IAutoMovieVector3 = {
      x: AutoMovieEngineMath.midpoint(thumb.point.x, index.point.x),
      y: AutoMovieEngineMath.midpoint(thumb.point.y, index.point.y),
      z: AutoMovieEngineMath.midpoint(thumb.point.z, index.point.z),
    };
    const centre: IAutoMovieVector3 = { ...middle, z: middle.z + 0.025 };
    const wrist: IAutoMovieVector3 = body.poseResolution.prepareBones(["rightHand"])
      .map(pose)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      row.name === "button"
        ? AutoMovieEngineVector3.subtract(wrist, centre)
        : index.normal,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    const hardware: IAutoMoviePhysicalShape =
      row.name === "button"
        ? {
            id: "hardware",
            kind: "sphere",
            material: "steel",
            radius: RADIUS,
            transform: { position: centre, rotation },
          }
        : {
            id: "hardware",
            kind: "box",
            material: "steel",
            halfExtents: { x: 0.003, y: RADIUS, z: 0.003 },
            transform: {
              position: centre,
              rotation: AutoMovieEngineMath.rotationBetween(UP, normal),
            },
          };
    const affordances: readonly IAutoMovieAffordance[] = [
      testAffordance("slider", "slider", ZERO, rotation, {
        travel: STROKE,
        parts: [hardware.id],
      }),
      testAffordance(
        "thumb",
        "surface",
        AutoMovieEngineVector3.addScaled(centre, normal, RADIUS),
        AutoMovieEngineMath.rotationBetween(UP, normal),
        { rides: "slider" },
      ),
      row.name === "button"
        ? testAffordance(
            "opening",
            "circular-aperture",
            shift(centre, STROKE / 2),
            AutoMovieEngineMath.rotationBetween(UP, X),
            { radius: 0.006 },
          )
        : testAffordance(
            "index",
            "surface",
            AutoMovieEngineVector3.addScaled(centre, normal, -RADIUS),
            AutoMovieEngineMath.rotationBetween(
              UP,
              AutoMovieEngineVector3.scale(normal, -1),
            ),
            { rides: "slider" },
          ),
    ];
    return {
      subject: FIXTURE,
      frame: { position: ZERO, rotation },
      points: {},
      fixed: true,
      affordances,
      shapes: [hardware],
      tracks: [
        { articulation: "slider", start: 0, duration: 0, travel: () => row.from },
      ],
      articulate: ({ slider = 0 }): IAutoMovieMotionHumanProp.IPosed => ({
        affordances: affordances.map((affordance): IAutoMovieAffordance => {
          if (affordance.rides !== "slider") return affordance;
          return {
            ...affordance,
            frame: {
              ...affordance.frame,
              translation: shift(affordance.frame.translation, slider),
            },
          };
        }),
        shapes: [
          {
            ...hardware,
            transform: { ...hardware.transform, position: shift(centre, slider) },
          },
        ],
      }),
    };
  }

  function shift(point: IAutoMovieVector3, travel: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(point, X, travel);
  }

  function site(id: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity: FIXTURE, site: id };
  }

  function eventTime(motion: IAutoMovieMotionHumanPrepared, name: string): number {
    return motion.events.find(
      (event: IAutoMovieMotionEvent) => event.name === name,
    )!.time;
  }

  test("Buttoning and zipping place the pinch, drive and release on one clock", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: "actor",
      body,
      at: ZERO,
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
    const ready: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
      performer.subject,
    ).play({ name: "readyFastener", template: readyHand, params: {} });
    const setup: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "fasten-take",
        performers: [performer],
        composition: ready.node,
      });
    const approach: IAutoMoviePose = setup.pose(performer.subject)(setup.end);
    const rows: readonly ICase[] = [
      { name: "button", from: 0, to: STROKE },
      { name: "button", direction: "open", from: STROKE, to: 0 },
      { name: "zip", direction: "open", from: 0, to: STROKE },
      { name: "zip", direction: "close", from: STROKE, to: 0 },
      { name: "zip", direction: "open", from: 0, to: 0.018, travel: 0.018 },
    ];
    for (const row of rows) {
      const fastener: IAutoMovieMotionHumanFasten["fastener"] =
        row.name === "button"
          ? { type: "button", button: site("thumb"), opening: site("opening") }
          : {
              type: "zip",
              pull: [site("thumb"), site("index")],
              articulation: "slider",
              ...(row.travel === undefined ? {} : { travel: row.travel }),
            };
      const params: IAutoMovieMotionHumanFasten = {
        fastener,
        duration: DURATION,
        ...(row.direction === undefined ? {} : { direction: row.direction }),
      };
      const take: AutoMovieMotionHumanPerformance =
        new AutoMovieMotionHumanPerformance({
          seed: "fasten-take",
          performers: [performer],
          props: [fixture(body, approach, row)],
          composition: ready.play({
            name: row.name,
            template: AutoMovieMotionHumanDressing.fasten,
            params,
          }).node,
        });
      const label: string = `${row.name} ${row.direction ?? "close"} to ${row.to}`;
      const segment: IAutoMovieMotionHumanSegment = take
        .segments(performer.subject)
        .find((candidate: IAutoMovieMotionHumanSegment) => candidate.name === row.name)!;
      const { motion, offset }: IAutoMovieMotionHumanSegment = segment;
      const stroke: number = eventTime(motion, "stroke");
      const release: number = eventTime(motion, "relax");
      assert.deepEqual(motion.decisive, "fastened", `${label} decisive event`);
      assert.ok(stroke > 0 &&
          release < motion.end &&
          nclose(eventTime(motion, "pinched"), stroke) &&
          nclose(release - stroke, DURATION) &&
          nclose(eventTime(motion, "fastened"), release) &&
          nclose(take.end, offset + motion.end), `${label} phases and events on the stroke clock`);
      const grip: readonly IAutoMovieMotionHumanPreparedContact[] =
        motion.contacts.filter((contact) => contact.kind === "grip");
      assert.deepEqual(grip.map((c) => c.region), ["thumbPadRight", "indexPadRight"], `${label} working pads`);
      assert.ok(grip.every((contact) =>
          contact.part === "rightHand" &&
          contact.support.kind === "prop" &&
          contact.support.subject === FIXTURE &&
          contact.support.carries === false &&
          nclose(contact.start * motion.end, stroke) &&
          nclose(contact.end * motion.end, release),
        ), `${label} grip window on the fixture`);
      const state: ReturnType<AutoMovieMotionHumanPerformance["state"]> =
        take.state(FIXTURE);
      assert.ok(nclose(state(offset + stroke).slider!, row.from) &&
          nclose(state(offset + release).slider!, row.to) &&
          nclose(state(take.end).slider!, row.to), `${label} slider endpoints and retained travel`);
      assertTakeClean(label, take);
    }
  });
});

/**
 * Pin the headwear rows' phase cues and transfer from grip to wear.
 *
 * Scenarios:
 *
 * 1. A right-hand hat goes onto the crown and a left-hand pair of glasses
 *    goes onto the nose bridge.
 * 2. A held prop becomes worn at the decisive cue, before the standing and
 *    walking cut opens.
 * 3. The same seed replays the cue times. A prop without entry custody is
 *    refused beside the admitted held prop.
 *
 */
describe("dressing wardrobe template plan dress", () => {
  const { CLOCK_ERROR, ONE, ZERO, eventTime } = wardrobeTemplatePlanFixtures;

  /** Staged side and body region for each headwear row. */
  interface IDressRow {
    item: IAutoMovieMotionHumanDress.Item;
    hand: AutoMovieHumanSide;
    region: AutoMovieHumanoidRegion;
  }

  /** Put the wear socket ahead of the carrying wrist at entry. */
  function headwear(
    body: IAutoMovieMotionHumanBody,
    item: IAutoMovieMotionHumanDress.Item,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanProp {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const link: AutoMovieHumanoidBone = `${side}Hand`;
    const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: { type: "link", link } },
    )(0);
    const hat: boolean = item === "hat";
    const wear: IAutoMovieAffordance = {
      id: "wear",
      kind: "socket",
      frame: {
        translation: hat ? { x: 0, y: 0.1, z: 0 } : ZERO,
        rotation: hat
          ? { x: 1, y: 0, z: 0, w: 0 }
          : { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        scale: ONE,
      },
      extent: null,
    };
    return {
      subject: item,
      frame: {
        position: {
          x: hand.position.x + (side === "right" ? 0.12 : -0.02),
          y: hand.position.y + 0.14,
          z: hand.position.z + 0.1,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: [wear],
      shapes: hat
        ? [
            {
              id: "brim",
              material: "felt",
              kind: "box",
              transform: {
                position: ZERO,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              halfExtents: { x: 0.14, y: 0.002, z: 0.14 },
            },
          ]
        : [],
    };
  }

  test("Pin the headwear rows' phase cues and transfer from grip to wear", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rows: readonly IDressRow[] = [
      { item: "hat", hand: "right", region: "crown" },
      { item: "glasses", hand: "left", region: "noseBridge" },
    ];
    for (const { item, hand, region } of rows) {
      const prop: IAutoMovieMotionHumanProp = headwear(body, item, hand);
      const params: IAutoMovieMotionHumanDress.IParams = {
        item,
        prop: prop.subject,
      };
      const options: motionActionContext.IOptions = {
        props: [prop],
        holds: { [hand]: prop.subject },
        seed: "headwear",
      };
      const prepare: typeof AutoMovieMotionHumanWardrobe.dressHat =
        item === "hat"
          ? AutoMovieMotionHumanWardrobe.dressHat
          : AutoMovieMotionHumanWardrobe.dressGlasses;
      const motion: IAutoMovieMotionHumanPrepared = prepare(
        motionActionContext(body, { prop: params.prop }, options),
      );
      const ready: number = eventTime(motion, "ready");
      const stroke: number = eventTime(motion, "stroke");
      const relax: number = eventTime(motion, "relax");
      assert.equal(motion.family, "dress");
      assert.equal(motion.decisive, "stroke");
      assert.ok(ready > 0);
      assert.ok(nclose(eventTime(motion, "strokeStart"), ready, CLOCK_ERROR));
      assert.ok(nclose(stroke - ready, 0.4, CLOCK_ERROR));
      assert.ok(nclose(relax - stroke, 0.15, CLOCK_ERROR));
      assert.ok(relax < motion.end);
      for (const family of ["stand", "walk"] as const)
        assert.deepEqual(motion.interrupts[family]?.[0]?.window, {
          start: "relax",
          end: 1,
        });
      const grip: IAutoMovieMotionHumanPreparedContact | undefined =
        motion.contacts.find(
          (contact) =>
            contact.kind === "grip" &&
            contact.part === `${hand}Hand` &&
            contact.support.kind === "prop" &&
            contact.support.subject === prop.subject,
        );
      assert.ok(grip);
      assert.ok(nclose(grip.start, 0, CLOCK_ERROR));
      assert.ok(nclose(grip.end * motion.end, stroke, CLOCK_ERROR));
      assert.equal(motion.wears.length, 1);
      const [wear] = motion.wears;
      assert.ok(wear);
      assert.equal(wear.prop, prop.subject);
      assert.equal(wear.bone, body.surfaces.regions[region]?.bone);
      assert.ok(nclose(wear.start * motion.end, stroke, CLOCK_ERROR));

      const replay: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.dress(
        motionActionContext(body, params, options),
      );
      assert.deepEqual(
        replay.events.map(({ name }) => name),
        motion.events.map(({ name }) => name),
      );
      for (const [index, event] of replay.events.entries())
        assert.ok(nclose(event.time, motion.events[index]!.time, CLOCK_ERROR));
      assert.equal(
        captureRefusal(AutoMovieMotionHumanRefusal, () =>
          AutoMovieMotionHumanWardrobe.dress(
            motionActionContext(body, params, { ...options, holds: {} }),
          ),
        )?.kind,
        "affordance",
      );
      if (item === "hat") {
        const socket: IAutoMovieAffordance = prop.affordances![0]!;
        const sidewalls: IAutoMovieMotionHumanProp = {
          ...prop,
          affordances: [
            socket,
            { ...socket, id: "hold", kind: "handle" },
            { ...socket, id: "brace", kind: "handle" },
          ],
        };
        const helmet: AutoMovieMotionHumanRefusal | null = captureRefusal(
          AutoMovieMotionHumanRefusal,
          () =>
            AutoMovieMotionHumanWardrobe.dress(
              motionActionContext(body, params, {
                ...options,
                props: [sidewalls],
              }),
            ),
        );
        assert.equal(helmet?.kind, "affordance");
        assert.equal(helmet?.axis, "prop");
      }
    }
  });
});

/**
 * Transfer a rigid helmet from its two side grips at the authored release.
 *
 * Scenarios:
 * 1. Lift, seat and release keep their cues, and wear starts at release.
 * 2. Zero time for the descent refuses beside the admitted course.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The rigid shell starts held by both side grips and becomes worn at release.
 * @evidence contracts/development/testing.md#behavioral-verification Call the public helmet template with the displayed two-handed entry and inspect the plan.
 * @evidence contracts/development/testing.md#independent-expectations The authored phase lengths fix each cue, and the wear begins when both hands release.
 */
describe("dressing wardrobe template plan helmet", () => {
  const { CLOCK_ERROR, ZERO, eventTime, stagedWardrobeHelmet } = wardrobeTemplatePlanFixtures;

  test("Transfer a rigid helmet from its two side grips at the authored release", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const neutral: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      neutral, { target: { type: "site", site: "crown" } },
    )(0);
    const helmet: IAutoMovieMotionHumanProp = stagedWardrobeHelmet(crown);
    const entry: IAutoMovieMotionHumanActionContext =
      motionActionContext(body, {}, { props: [helmet] });
    const phases = AutoMovieMotionHumanPhases.sequence(entry, {
      phases: [{ name: "ready", length: 1, fixed: true, event: false }],
    });
    const grip: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(entry, {
        phases,
        base: AutoMovieMotionHumanBase.entered(entry, { phases }),
        parts: [
          AutoMovieMotionHumanCustody.share(entry, {
            phases,
            prop: helmet.subject,
            frame: { type: "world", transform: helmet.frame },
            holders: [
              { side: "left", site: "brace", start: "start" },
              { side: "right", site: "hold", start: "start" },
            ],
            path: [
              {
                time: "start",
                pose: {
                  position: ZERO,
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            ],
          }),
        ],
      });
    const posture: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, grip)(
        0,
        grip.inputs.map(() => ({
          transform: helmet.frame,
          velocity: ZERO,
          angularVelocity: ZERO,
          acceleration: ZERO,
        })),
        undefined,
        entry.entry.posture,
      );
    const params: AutoMovieMotionHumanWardrobe.IHelmet = {
      prop: helmet.subject,
      lift: 2,
      lower: 1,
      seat: 0.5,
      recover: 0.5,
    };
    const context = motionActionContext(body, params, {
      posture,
      props: [helmet],
      holds: { left: helmet.subject, right: helmet.subject },
    });
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWardrobe.dressHelmet(context);
    assert.equal(motion.decisive, "release");
    for (const [event, time] of [["lifted", 2], ["placed", 3], ["release", 3.5], ["relax", 4]] as const)
      assert.ok(nclose(eventTime(motion, event), time, CLOCK_ERROR), event);
    const wear = motion.wears.find(({ prop }) => prop === helmet.subject);
    assert.equal(wear?.bone, "head");
    assert.ok(wear && nclose(wear.start * motion.end, 3.5, CLOCK_ERROR));
    assert.equal(motion.contacts.filter(({ kind }) => kind === "grip").length, 2);
    assert.equal(motion.holds.length, 0);
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanWardrobe.dressHelmet({
          ...context, params: { ...params, lower: 0 },
        }),
      )?.axis,
      "times",
    );
  });
});

/**
 * Preserve the authored neck loop cues and transfer wear to its recipient.
 *
 * Scenarios:
 * 1. A two-handed loop lifts, seats and transfers on the authored clock.
 * 2. Zero time to descend refuses before the course is prepared.
 */
describe("dressing wardrobe template plan neck loop", () => {
  const { ZERO, eventTime, stagedWardrobeNeckLoop } = wardrobeTemplatePlanFixtures;

  test("Preserve the authored neck loop cues and transfer wear to its recipient", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const recipient: IAutoMovieMotionHumanBody = await humanFixtureBody(
      "f-small",
    );
    const partner: IAutoMovieMotionHumanActionContext = motionActionContext(
      recipient,
      {},
      { at: { x: 0, y: -0.1, z: 0.4 } },
    );
    const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      partner,
      { target: { type: "site", site: "crown" } },
    )(0);
    const prop: IAutoMovieMotionHumanProp = stagedWardrobeNeckLoop(crown);
    const params: AutoMovieMotionHumanWardrobe.IPlaceOverHead = {
      prop: prop.subject,
      partner: "recipient",
      lift: 1,
      lower: 1,
      seat: 0.25,
      recover: 0.5,
    };
    const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      params,
      { props: [prop] },
    );
    const phases: IAutoMovieMotionHumanPhases<"start" | "close" | "end"> =
      AutoMovieMotionHumanPhases.sequence(staged, {
        phases: [{ name: "close", length: 1, fixed: true, event: false }],
      });
    const grip: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
      staged,
      {
        phases,
        base: preparedMotion.part(),
        parts: [
          AutoMovieMotionHumanCustody.share(staged, {
            phases,
            prop: prop.subject,
            frame: { type: "world", transform: ORIGIN },
            holders: [
              { side: "left", site: "holdLeft", start: "start" },
              { side: "right", site: "holdRight", start: "start" },
            ],
            path: [{ time: "start", pose: prop.frame }],
          }),
        ],
      },
    );
    const posture: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, grip)(
        0,
        grip.inputs.map(() => ({
          transform: prop.frame,
          velocity: ZERO,
          angularVelocity: ZERO,
          acceleration: ZERO,
        })),
        undefined,
        staged.entry.posture,
      );
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead> =
      motionActionContext(body, params, {
        posture,
        props: [prop],
        holds: { left: prop.subject, right: prop.subject },
        partners: [
          {
            subject: params.partner,
            body: recipient,
            plan: syntheticHumanPlan({
              duration: 3,
              posture: partner.entry.posture,
            }),
          },
        ],
      });
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWardrobe.placeOverHead(context);
    assert.equal(motion.family, "dress");
    assert.equal(motion.decisive, "release");
    assert.equal(motion.end, 2.75);
    for (const [event, time] of [
      ["lifted", 1], ["placed", 2], ["release", 2.25], ["relax", 2.75],
    ] as const) assert.equal(eventTime(motion, event), time);
    const wear = motion.wears.find(
      ({ prop: subject }) => subject === prop.subject,
    );
    assert.equal(wear?.wearer, params.partner);
    assert.equal(wear?.start, 2.25 / 2.75);
    assert.equal(motion.holds.length, 0);
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanWardrobe.placeOverHead({
          ...context,
          params: { ...params, lower: 0 },
        }),
      )?.axis,
      "times",
    );
  });
});

/**
 * Pin staged sleeve and seated footwear rows to their authored phase cues.
 *
 * Scenarios:
 * 1. Sleeve insertion and withdrawal share the aperture, with the same
 *    crossing and clearance times and no change of dress custody.
 * 2. Seated donning transfers custody at the clearance cue. The seat and
 *    opposite foot remain supported. Standing refuses both footwear rows.
 *
 * The footwear cases share the seated entry of `footwearEntryFixture`, which
 * the Reach footwear case also stages.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Cover both sleeve directions, a timed seated shoe exchange and its standing refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Call the wardrobe thread template against staged, in-memory props and seated or standing entries.
 * @evidence contracts/development/testing.md#independent-expectations The phase lengths place the crossing and custody cues, and the seat and opposite plant span the shoe exchange.
 */
describe("dressing wardrobe template plan thread", () => {
  const { CLOCK_ERROR, eventTime } = wardrobeTemplatePlanFixtures;

  /** The seated entry holding the shoe, staged once for both footwear cases. */
  let seatedEntry: Promise<{
    body: IAutoMovieMotionHumanBody;
    entry: IAutoMovieMotionHumanActionContext;
    shoe: IAutoMovieMotionHumanProp;
  }> | undefined;
  function stageSeated() {
    return (seatedEntry ??= humanFixtureBody("m-average").then((body) => ({
      body,
      ...footwearEntryFixture(body),
    })));
  }

  test("Sleeve insertion and withdrawal share the aperture's cues and keep dress custody", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const posed: IAutoMovieResolvedBones =
      body.poseResolution.resolveMap(standing.entry.pose);
    const shoulder: IAutoMovieVector3 =
      posed[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const other: IAutoMovieVector3 =
      posed[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "jacket",
      AutoMovieArchetypeStageJacket.create({
        id: "jacket",
        width: 0.39,
        depth: 0.3,
        length: 0.48,
        sleeveWidth: 0.19,
        sleeveLength: 0.04,
        zipTravel: 0.15,
      }),
      {
        at: {
          x: (shoulder.x + other.x) / 2,
          y: (shoulder.y + other.y) / 2 - 0.085,
          z: (shoulder.z + other.z) / 2 + 0.1,
        },
        yaw: 0,
      },
    );
    for (const kind of ["sleeveIn", "sleeveOut"] as const) {
      const params: AutoMovieMotionHumanWardrobe.IThread = {
        kind,
        prop: jacket.subject,
        side: "left",
        approach: 1,
        passage: 0.125,
        recover: 0.5,
      };
      const context = motionActionContext(body, params, { props: [jacket] });
      const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.thread(
        context,
      );
      assert.equal(motion.decisive, "sleeveClear");
      assert.ok(nclose(eventTime(motion, "sleeveOpening"), 1, CLOCK_ERROR));
      assert.ok(nclose(eventTime(motion, "sleeveClear"), 1.125, CLOCK_ERROR));
      assert.ok(nclose(eventTime(motion, "relax"), 1.625, CLOCK_ERROR));
      assert.equal(motion.interrupts.any?.[0]?.window.start, "relax");
      assert.equal(motion.wears.length, 0);
      assert.equal(motion.holds.length, 0);
      assert.equal(
        captureRefusal(AutoMovieMotionHumanRefusal, () =>
          AutoMovieMotionHumanWardrobe.thread({
            ...context, params: { ...params, passage: 0 },
          }),
        )?.axis,
        "times",
      );
    }
    // Left out, the three lengths are the measured passage's own clock.
    const params: AutoMovieMotionHumanWardrobe.IThread = {
      kind: "sleeveIn",
      prop: jacket.subject,
      side: "left",
    };
    const context = motionActionContext(body, params, { props: [jacket] });
    const measured = AutoMovieMotionHumanReach.measureThread(context, {
      garment: jacket.subject,
      limb: "leftArm",
      opening: "leftSleeveOpening",
      direction: "on",
    });
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWardrobe.thread(context);
    assert.ok(nclose(eventTime(motion, "sleeveOpening"), measured.opening, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "sleeveClear"), measured.clear, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "relax"), measured.end, CLOCK_ERROR));
  });

  test("A standing entry refuses both footwear rows", async () => {
    const { body, shoe } = await stageSeated();
    for (const kind of ["footwearOn", "footwearOff"] as const) {
      const params: AutoMovieMotionHumanWardrobe.IThread = {
        kind,
        prop: shoe.subject,
        side: "right",
        approach: 1,
        passage: 1,
        recover: 1,
      };
      const context = motionActionContext(body, params, { props: [shoe] });
      assert.equal(
        captureRefusal(AutoMovieMotionHumanRefusal, () =>
          AutoMovieMotionHumanWardrobe.thread(context),
        )?.kind,
        "base",
      );
    }
  });

  test("Seated donning transfers custody at the clearance cue and keeps the seat and opposite plant", async () => {
    const { entry, shoe } = await stageSeated();
    // Keep the admitted authored clock separate from the natural-clock fit.
    // The Reach footwear case measures the same geometry and verifies its path.
    const approach: number = 2.1552;
    const passage: number = 0.7056;
    const params: AutoMovieMotionHumanWardrobe.IThread = {
      kind: "footwearOn",
      prop: shoe.subject,
      side: "right",
      approach,
      passage,
      recover: 1.34,
    };
    const clear: number = approach + passage;
    const seated: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IThread> =
      { ...entry, params };
    const fitted: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.thread(
      seated,
    );
    assert.equal(fitted.decisive, "footwearWorn");
    assert.ok(
      nclose(eventTime(fitted, "footwearOpening"), approach, CLOCK_ERROR),
    );
    assert.ok(nclose(eventTime(fitted, "footwearWorn"), clear, CLOCK_ERROR));
    const wear = fitted.wears.find(({ prop }) => prop === shoe.subject);
    assert.equal(wear?.bone, "rightFoot");
    assert.ok(wear && nclose(wear.start * fitted.end, clear, CLOCK_ERROR));
    assert.ok(fitted.contacts.some(({ kind, start, end }) =>
      kind === "seat" && start === 0 && end === 1));
    assert.ok(fitted.contacts.some(({ part, kind, start, end }) =>
      part === "leftFoot" && kind === "plant" && start === 0 && end === 1));
  });
});

/**
 * Pin both zip directions from a partially closed slider.
 *
 * Scenarios:
 *
 * 1. A slider at 0.05 m opens to zero with the left hand and closes to its
 *    0.12 m stop with the right hand, using the same entry slider state.
 * 2. The drive begins at `zipHeld`, ends at `strokeEnd`, and the return
 *    ends at the `relax` cut.
 * 3. An occupied or supporting hand and an undeclared zip are refused
 *    alongside the admitted free-hand plan.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both slider directions, the cue windows and the entry refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public wardrobe template and reads its plan, drive keys and claims.
 * @evidence contracts/development/testing.md#independent-expectations Uses the declared stops and entry coordinate to set each expected displacement, and the shared transport primitive to verify the phase lengths.
 *
 */
describe("dressing wardrobe template plan zip", () => {
  const { CLOCK_ERROR, ONE, ZERO, eventTime } = wardrobeTemplatePlanFixtures;

  /** Staged side and independent stop for each zip direction. */
  interface IZipRow {
    kind: AutoMovieMotionHumanWardrobe.IZip["kind"];
    side: AutoMovieHumanSide;
    endpoint: number;
    distance: number;
  }

  /** Stage the same partially closed pull in front of either working hand. */
  function zipContext(
    body: IAutoMovieMotionHumanBody,
    kind: AutoMovieMotionHumanWardrobe.IZip["kind"],
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> {
    const position: IAutoMovieVector3 = {
      x: side === "left" ? 0.3 : -0.3,
      y: 1.1,
      z: 0.35,
    };
    const slider: IAutoMovieAffordance = {
      id: "zip",
      kind: "slider",
      extent: null,
      parts: ["pull"],
      travel: 0.12,
      frame: {
        translation: position,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: ONE,
      },
    };
    const pull: IAutoMoviePhysicalShape = {
      id: "pull",
      kind: "box",
      material: "steel",
      transform: { position, rotation: slider.frame.rotation },
      halfExtents: { x: 0.008, y: 0.012, z: 0.002 },
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "jacket",
      frame: { position: ZERO, rotation: slider.frame.rotation },
      points: {
        zip: {
          point: { ...position, y: position.y + 0.05 },
          normal: { x: 0, y: 1, z: 0 },
        },
      },
      affordances: [slider],
      shapes: [pull],
      articulate: ({ zip = 0 }): IAutoMovieMotionHumanProp.IPosed => {
        const translation: IAutoMovieVector3 = {
          ...position,
          y: position.y + zip,
        };
        return {
          affordances: [{ ...slider, frame: { ...slider.frame, translation } }],
          shapes: [
            { ...pull, transform: { ...pull.transform, position: translation } },
          ],
        };
      },
    };
    const neutral: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> =
      motionActionContext(
        body,
        { kind, prop: prop.subject, side },
        { props: [prop] },
      );
    const reader: IAutoMovieMotionHumanPropReader = {
      ...neutral.prop(prop.subject),
      state: () => ({ zip: 0.05 }),
    };
    return {
      ...neutral,
      prop: (subject: string): IAutoMovieMotionHumanPropReader =>
        subject === prop.subject ? reader : neutral.prop(subject),
    };
  }

  /** Evaluate the sole interval at an authored boundary. */
  function curveValue(
    curve: IAutoMovieMotionHumanPreparedCurve,
    elapsed: number,
  ): number {
    return curve.coefficients.reduce(
      (sum, coefficient, power) => sum + coefficient * elapsed ** power,
      0,
    );
  }

  test("Pin both zip directions from a partially closed slider", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rows: readonly IZipRow[] = [
      { kind: "openZip", side: "left", endpoint: 0, distance: 0.05 },
      { kind: "closeZip", side: "right", endpoint: 0.12, distance: 0.07 },
    ];
    for (const { kind, side, endpoint, distance } of rows) {
      const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> =
        zipContext(body, kind, side);
      const motion: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanWardrobe.wardrobe(context);
      assert.equal(motion.family, "wardrobe");
      assert.equal(motion.decisive, "strokeEnd");
      const grip: number = eventTime(motion, "zipHeld");
      const release: number = eventTime(motion, "strokeEnd");
      assert.ok(grip > 0 && grip < release && release < motion.end);
      const stroke: number = AutoMovieMotionHumanVariation.transport(context, {
        distance,
        target: 0,
      }).duration;
      assert.ok(nclose(release - grip, stroke, CLOCK_ERROR));
      assert.ok(nclose(eventTime(motion, "drive"), grip, CLOCK_ERROR));
      assert.ok(nclose(eventTime(motion, "driven"), release, CLOCK_ERROR));
      assert.ok(nclose(eventTime(motion, "relax"), motion.end, CLOCK_ERROR));
      assert.deepEqual(motion.interrupts.any?.[0]?.window, {
        start: "relax",
        end: 1,
      });
      assert.equal(motion.drives.length, 1);
      const [drive] = motion.drives;
      assert.ok(drive);
      assert.equal(drive.prop, "jacket");
      assert.equal(drive.articulation, "zip");
      assert.ok(nclose(drive.travel.times[0]!, grip, CLOCK_ERROR));
      assert.ok(nclose(drive.travel.times[1]!, release, CLOCK_ERROR));
      assert.ok(nclose(curveValue(drive.travel, 0), 0.05, CLOCK_ERROR));
      assert.ok(
        nclose(curveValue(drive.travel, release - grip), endpoint, CLOCK_ERROR),
      );
      const claim: IAutoMovieMotionHumanPrepared["claims"][number] | undefined =
        motion.claims.find((candidate) => candidate.site === "zip");
      assert.ok(claim);
      assert.equal(claim.holder.effector, `${side}Hand`);
      assert.equal(claim.role, "grip");
      assert.ok(nclose(claim.start, grip, CLOCK_ERROR));
      assert.ok(nclose(claim.end, release, CLOCK_ERROR));
      const occupied: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanWardrobe.wardrobe({
            ...context,
            entry: { ...context.entry, holds: { [side]: "other" } },
          }),
      );
      assert.equal(occupied?.kind, "affordance");
      assert.equal(occupied?.axis, "side");
      const supporting: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanWardrobe.wardrobe({
            ...context,
            entry: {
              ...context.entry,
              supports: [
                ...context.entry.supports,
                {
                  part: `${side}Hand`,
                  kind: "bear",
                  support: { kind: "ground" },
                },
              ],
            },
          }),
      );
      assert.equal(supporting?.kind, "affordance");
      assert.equal(supporting?.axis, "side");
      const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanWardrobe.wardrobe({
            ...context,
            prop: (subject: string): IAutoMovieMotionHumanPropReader => {
              const reader: IAutoMovieMotionHumanPropReader = context.prop(
                subject,
              );
              return { ...reader, prop: { ...reader.prop, affordances: [] } };
            },
          }),
      );
      assert.equal(missing?.kind, "affordance");
      assert.equal(missing?.axis, "opening");
    }
  });
});
