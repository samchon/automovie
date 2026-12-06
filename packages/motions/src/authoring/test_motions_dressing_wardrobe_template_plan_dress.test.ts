import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWardrobe,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";

const { CLOCK_ERROR, ONE, ZERO, eventTime } = wardrobeTemplatePlanFixtures;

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
export async function test_motions_dressing_wardrobe_template_plan_dress(): Promise<void> {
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
}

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
