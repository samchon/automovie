import {
  AutoMovieArchetypeBow,
  AutoMovieArchetypeStageShaftToken,
} from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * An archer takes an arrow between the fingertips while the other hand keeps
 * the bow, lays it on the string of the bow in the other hand,
 * draws and looses: the arrow's nock meets the string's nock, the drawing hand
 * meets the string at full draw, and the arrow leaves the hand at the release.
 */
export function archeryFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "archery-quiver-draw",
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready().node,
      promises: [
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "arrow",
          open: true,
          during: { type: "at", instants: [at("quiverDraw", "drawn")] },
        },
        {
          type: "contact",
          part: "leftHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: [at("quiverDraw", "drawn")] },
        },
      ],
    },
    {
      name: "archery-nock",
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready().play({
        name: "nock",
        template: AutoMovieMotionHumanArchery.nock,
        params: { bow: "bow", arrow: "arrow" },
      }).node,
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "arrow", site: "nock" },
          b: { type: "site", prop: "bow", site: "nock" },
          during: { type: "at", instants: [at("nock", "release")] },
        },
        {
          type: "order",
          instants: [at("nock", "nocked"), at("nock", "release")],
        },
      ],
    },
    {
      name: "archery-draw",
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready()
        .play({
          name: "nock",
          template: AutoMovieMotionHumanArchery.nock,
          params: { bow: "bow", arrow: "arrow" },
        })
        .play({
          name: "drawBow",
          template: AutoMovieMotionHumanArchery.drawBow,
          params: { bow: "bow" },
        }).node,
      promises: [
        {
          type: "meet",
          a: { type: "socket", socket: "gripRight" },
          b: { type: "site", prop: "bow", site: "string" },
          during: { type: "at", instants: [at("drawBow", "drawn")] },
        },
        {
          type: "order",
          instants: [at("drawBow", "draw"), at("drawBow", "drawn")],
        },
      ],
    },
    {
      name: "archery-loose",
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready()
        .play({
          name: "nock",
          template: AutoMovieMotionHumanArchery.nock,
          params: { bow: "bow", arrow: "arrow" },
        })
        .play({
          name: "drawBow",
          template: AutoMovieMotionHumanArchery.drawBow,
          params: { bow: "bow" },
        })
        .play({
          name: "loose",
          template: AutoMovieMotionHumanArchery.loose,
          params: { bow: "bow", arrow: "arrow", speed: ARROW_SPEED },
        }).node,
      promises: [
        {
          type: "order",
          instants: [at("drawBow", "drawn"), at("loose", "release")],
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "arrow",
          open: false,
          during: { type: "at", instants: [at("loose", "followThrough")] },
        },
        {
          type: "contact",
          part: "leftHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: [at("loose", "followThrough")] },
        },
      ],
    },
  ];
}

/** The archer stands, takes the bow in the left hand and the arrow in the right. */
function ready(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUpBow",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "bow", handle: "grip", hand: "left", lift: 0 },
    })
    .play({
      name: "quiverDraw",
      template: AutoMovieMotionHumanArchery.quiverDraw,
      params: { arrow: "arrow", bow: "bow" },
    });
}

/** An event of the archer's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A horse bow standing at the left hand's reach. */
function bow(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "bow",
    requireArchetypeFixture(
      AutoMovieArchetypeBow.create({ kind: "horseBow", model: "warrior" }),
    ),
    { at: { x: 0.25, y: 1.0, z: 0.3 }, yaw: 0, fixed: false },
  );
}

/** A war arrow lying at the right hand's reach. */
function arrow(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "arrow",
    requireArchetypeFixture(
      AutoMovieArchetypeStageShaftToken.create({
        id: "arrow",
        kind: "arrow",
        model: "westminster",
        length: 0.78,
      }),
    ),
    { at: { x: -0.24, y: 0.92, z: 0.12 }, yaw: 0, fixed: false },
  );
}

/**
 * The arrow's speed off a Turkish horn war bow of 72.1 lb at 28 in with a
 * 100.3 g arrow, metres per second (Karpowicz, Turkish Bow Tests, 2005).
 */
const ARROW_SPEED: number = 40.0;
