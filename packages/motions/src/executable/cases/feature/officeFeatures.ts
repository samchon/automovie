import { AutoMovieArchetypeLaptop, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanOffice as Office } from "../../../templates/everyday/tasks/AutoMovieMotionHumanOffice";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A person at a workbench opens a laptop and shuts it. One hand holds the lid's
 * edge until it has turned, the other palm lies on the deck meanwhile, the deck
 * stays where it stood, and the eyes end on the display that was opened.
 */
export function officeFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "office-laptop-open",
      location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 20, column: 7 },
      performers: [PERFORMER],
      props: [BENCH, { ...LAPTOP, travels: { hinge: OPENING } }],
      composition: STANDING.play({
        id: "laptop",
        location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 24, column: 29 },
        ...AutoMovieMotionHumanChain.modify(
          Office.openCloseLaptop({
            laptop: LAPTOP.id, hand: "right", steady: "palmRestSteady", gripClosed: 0.14, turn: 1.2, move: Office.LIDS.open,
          }),
          { gaze: {
            target: { type: "site", entity: LAPTOP.id, site: "screen" },
            recruit: "head", start: "turnStart", end: "end",
          } },
        ),
      }),
      promises: [
        ...HANDS,
        { ...LID_TRAVEL, minimum: 0.1 },
        ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
          type: "aim",
          bone,
          at: { type: "site", prop: LAPTOP.id, site: "screen" },
          during: { type: "at", instants: [event("lidTurned")] },
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        })),
      ],
    },
    {
      name: "office-laptop-close",
      location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 50, column: 7 },
      performers: [PERFORMER],
      props: [BENCH, LAPTOP],
      composition: STANDING.play({
        id: "laptop",
        location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 54, column: 29 },
        ...Office.openCloseLaptop({
          laptop: LAPTOP.id, hand: "right", steady: "palmRestSteady", gripClosed: 0.14, turn: 1, move: Office.LIDS.close,
        }),
      }),
      promises: [...HANDS, { ...LID_TRAVEL, maximum: -0.1 }],
    },
  ];
}

/** An instant of the act on the laptop. */
function event(name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action: "laptop" };
}

const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The person stands at the bench before the act. */
const STANDING = AutoMovieMotionHumanChain.subject("a").play({
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 74, column: 57 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
});

const BENCH: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
  id: "bench",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 80, column: 77 },
  subject: AutoMovieArchetypeTable.create({
    kind: "workbench",
    id: "bench",
    location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 83, column: 36 },
    height: 0.92,
    mass: 52,
  }, 1),
  frame: { position: { x: 0, y: 0, z: 0.72 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  fixed: true,
});

/** How far the laptop's hinge turns, in degrees. It stands open at 0. */
const OPENING = Office.LIDS.open.angle;

/** The laptop lies on the bench with its keys toward the person. */
const LAPTOP: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
  id: "laptop",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 98, column: 78 },
  subject: AutoMovieArchetypeLaptop.create({
    id: "laptop",
    location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 101, column: 37 },
    model: "air13",
    opening: OPENING,
    margin: 0.008,
    lidThickness: 0.006,
    lidMass: 0.39,
    palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
  }),
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  mounted: {
    prop: "bench",
    point: "top",
    offset: { position: { x: 0, y: 0, z: -0.13 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
  },
});

/** The lid's edge moves up or down while it is held. */
const LID_TRAVEL = {
  type: "travel",
  point: { type: "site", prop: "laptop", site: "lidGrip" },
  from: event("turnStart"),
  to: event("lidTurned"),
  measure: "height",
} as const satisfies IMotionFeaturePromise.ITravel;

/** What both hands do, whichever way the lid turns. */
const HANDS: readonly IMotionFeaturePromise[] = [
  { type: "order", instants: [event("lidHeld"), event("turnStart"), event("lidTurned"), event("end")] },
  {
    type: "meet",
    a: { type: "socket", socket: "gripRight" },
    b: { type: "site", prop: "laptop", site: "lidGrip" },
    during: { type: "between", from: event("turnStart"), to: event("lidTurned") },
  },
  {
    type: "meet",
    a: { type: "region", region: "palmLeft" },
    b: { type: "site", prop: "laptop", site: "palmRestSteady" },
    during: { type: "between", from: event("lidHeld"), to: event("lidTurned") },
  },
  {
    type: "travel",
    point: { type: "site", prop: "laptop", site: "palmRestSteady" },
    from: event("start"),
    to: event("end"),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  },
  { type: "end", base: "standing" },
];
