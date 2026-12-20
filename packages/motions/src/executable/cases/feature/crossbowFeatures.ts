import {
  AutoMovieArchetypeArrow,
  AutoMovieArchetypeStageStockBowProp,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanCrossbow } from "../../../templates/siege/AutoMovieMotionHumanCrossbow";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A crossbowman takes the crossbow by its grip, brings it to the line of aim
 * and shoots: the trigger hand keeps the grip through the aim and the kick.
 * Spanning by the stirrup holds the foot in it while the hand draws the string;
 * spanning by the crank turns it in the hand; both draw the string's nock away
 * from where it rested. A loaded bolt's nock sits on the crossbow's and the
 * hand has let the bolt go.
 */
export function crossbowFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "crossbow-aim",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 29, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      composition: held().play({
        id: "aim",
        location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 34, column: 9 },
        ...AutoMovieMotionHumanCrossbow.aim({ crossbow: "crossbow" }),
      }),
      promises: [gripped("aim", "aimed")],
    },
    {
      name: "crossbow-shoot",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 41, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      composition: held()
        .play({
          id: "aim",
          location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 47, column: 11 },
          ...AutoMovieMotionHumanCrossbow.aim({ crossbow: "crossbow" }),
        })
        .play({
          id: "shoot",
          location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 52, column: 11 },
          ...AutoMovieMotionHumanCrossbow.shoot({ crossbow: "crossbow" }),
        }),
      promises: [
        {
          type: "order",
          instants: [at("aim", "aimed"), at("shoot", "break"), at("shoot", "risen")],
        },
        gripped("shoot", "risen"),
      ],
    },
    {
      name: "crossbow-span-stirrup",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 65, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "span",
        location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 70, column: 9 },
        ...AutoMovieMotionHumanCrossbow.spanStirrup({ crossbow: "crossbow" }),
      }),
      promises: [
        { type: "order", instants: [at("span", "draw"), at("span", "spanned")] },
        {
          type: "contact",
          part: "leftFoot",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "draw"), to: at("span", "spanned") },
        },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "at", instants: [at("span", "spanned")] },
        },
        drawn("span"),
      ],
    },
    {
      name: "crossbow-span-cranequin",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 94, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "span",
        location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 99, column: 9 },
        ...AutoMovieMotionHumanCrossbow.spanCranequin({ crossbow: "crossbow" }),
      }),
      promises: [
        { type: "order", instants: [at("span", "wind"), at("span", "spanned")] },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "wind"), to: at("span", "spanned") },
        },
        drawn("span"),
      ],
    },
    {
      name: "crossbow-load-bolt",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 116, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow(), bolt()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "load",
        location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 121, column: 9 },
        ...AutoMovieMotionHumanCrossbow.loadBolt({ crossbow: "crossbow", bolt: "bolt", hand: "right" }),
      }),
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "bolt", site: "nock" },
          b: { type: "site", prop: "crossbow", site: "nock" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "bolt",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
  ];
}

/** The string's nock leaves where it rested by the time the bow is spanned. */
function drawn(action: string): IMotionFeatureCase["promises"][number] {
  return {
    type: "travel",
    point: { type: "site", prop: "crossbow", site: "nock" },
    from: { type: "film", bound: "start" },
    to: at(action, "spanned"),
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

/**
 * The crossbow stood on its stirrup before the left foot, the stock upright
 * and the butt at the top, as a crossbowman sets it to span it by the foot.
 */
function standing(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 162, column: 5 },
    subject: AutoMovieArchetypeStageStockBowProp.create({ location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 163, column: 59 }, id: "crossbow" }),
    frame: {
      position: { x: 0.1, y: STOCK, z: 0.35 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    fixed: false,
  });
}

/** A bolt held in the right hand by the grip ahead of its nock. */
function bolt(): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "bolt",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 177, column: 7 },
      subject: requireArchetypeFixture(AutoMovieArchetypeArrow.create({ id: "bolt" })),
      frame: { position: { x: -0.2, y: 0.9, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
      fixed: false,
    }),
    held: { subject: "a", side: "right", site: "nockGrip" },
  };
}

/** The crossbowman stands and takes the crossbow by its grip in the right hand. */
function held(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 191, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 196, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "crossbow", handle: "grip", hand: "right", lift: 0 }),
    });
}

/** The right hand holds the crossbow at an instant of an action. */
function gripped(
  action: string,
  event: string,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: "crossbow",
    open: true,
    during: { type: "at", instants: [at(action, event)] },
  };
}

/** An event of the crossbowman's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** The butt's height, metres, at which the upright stock stands on the floor. */
const STOCK: number = 0.92;

/** A stock bow lying at the right hand's reach. */
function crossbow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 228, column: 5 },
    subject: AutoMovieArchetypeStageStockBowProp.create({ location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 229, column: 59 }, id: "crossbow" }),
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: false,
  });
}
