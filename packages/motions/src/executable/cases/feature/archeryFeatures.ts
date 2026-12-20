import {
  AutoMovieArchetypeBow,
  AutoMovieArchetypeStageShaftToken,
} from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 27, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready(),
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
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 52, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready().play({
        id: "nock",
        location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 57, column: 9 },
        ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow" }),
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 75, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready()
        .play({
          id: "nock",
          location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 81, column: 11 },
          ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow" }),
        })
        .play({
          id: "drawBow",
          location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 86, column: 11 },
          ...AutoMovieMotionHumanArchery.drawBow({ bow: "bow" }),
        }),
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
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 104, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [bow(), arrow()],
      composition: ready()
        .play({
          id: "nock",
          location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 110, column: 11 },
          ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow" }),
        })
        .play({
          id: "drawBow",
          location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 115, column: 11 },
          ...AutoMovieMotionHumanArchery.drawBow({ bow: "bow" }),
        })
        .play({
          id: "loose",
          location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 120, column: 11 },
          ...AutoMovieMotionHumanArchery.loose({ bow: "bow", arrow: "arrow", speed: ARROW_SPEED }),
        }),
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
function ready(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 154, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUpBow",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 159, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "bow", handle: "grip", hand: "left", lift: 0 }),
    })
    .play({
      id: "quiverDraw",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 164, column: 7 },
      ...AutoMovieMotionHumanArchery.quiverDraw({ arrow: "arrow", bow: "bow" }),
    });
}

/** An event of the archer's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A horse bow standing at the left hand's reach. */
function bow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "bow",
    location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 178, column: 5 },
    subject: AutoMovieArchetypeBow.create({ location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 179, column: 45 }, kind: "horseBow", model: "warrior" }),
    frame: { position: { x: 0.25, y: 1.0, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: false,
  });
}

/** A war arrow lying at the right hand's reach. */
function arrow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "arrow",
    location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 189, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeStageShaftToken.create({
        id: "arrow",
        kind: "arrow",
        model: "westminster",
        length: 0.78,
      }),
    ),
    frame: { position: { x: -0.24, y: 0.92, z: 0.12 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: false,
  });
}

/**
 * The arrow's speed off a Turkish horn war bow of 72.1 lb at 28 in with a
 * 100.3 g arrow, metres per second (Karpowicz, Turkish Bow Tests, 2005).
 */
const ARROW_SPEED: number = 40.0;
