import type {
  IAutoMovieBody,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Ictus = IAutoMovieMotionHumanInstrumentStroke.IIctus;

interface IMusicStage {
  baton?: IAutoMovieBody;
}

/**
 * A held baton beats a bar: its tip is at the place of each beat when the beat comes, in
 * the order of the meter, and the hand keeps the grip.
 */
export function musicFeatures(stage: IMusicStage = {}): readonly IMotionFeatureCase[] {
  return BARS.map(({ bar, places }): IMotionFeatureCase => {
    const ictuses: string[] = places.map((_, i) => `beat.${i + 1}`);
    return {
      name: `music-conduct-${places.length}-beats`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [baton(stage.baton ?? DEFAULT_BATON_BODY)];
      },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: here(),
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play({
            id: "take",
            location: here(),
            ...AutoMovieMotionHumanHandling.pickUp({ prop: "baton", handle: "grip", hand: "right", lift: 0.05, reach: 0.35, gripClosed: 0.12, liftOff: 0.15, lifted: 0.2 }),
          })
          .play({
            id: "conduct",
            location: here(),
            ...AutoMovieMotionHumanMusic.conduct({
              baton: "baton", bars: 1, bpm: 96, size: SIZE, rise: 0.35, lead: 0.45,
              frame: { left: socialActCase.world(-CENTRE.x, CENTRE.y, CENTRE.z), right: socialActCase.world(CENTRE.x, CENTRE.y, CENTRE.z) },
              ...bar,
            }),
          });
      },
      promises: [
        { type: "order", instants: ictuses },
        // The inward side of the right hand is the performer's left, +X.
        ...places.map(({ inward, up }, i): IMotionFeaturePromise => ({
          type: "meet",
          a: { type: "site", prop: "baton", site: "tip" },
          b: { type: "world", point: { x: CENTRE.x + SIZE * inward, y: CENTRE.y + SIZE * up, z: CENTRE.z } },
          during: { type: "at", instants: [ictuses[i]!] },
        })),
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "baton",
          open: true,
          during: { type: "at", instants: ictuses },
        },
      ],
    };
  });
}

/** A 0.35 m baton at the right hand's reach, its tip along +Z. */
function baton(body: IAutoMovieBody): IAutoMovieMotionPerformance.IProp {
  return rigidCaptureProp(
    {
      id: "baton",
      location: here(),
      frame: {
        position: { x: -0.22, y: 0.95, z: 0.15 },
        rotation: IDENTITY,
      },
      points: {},
    },
    "baton",
    body,
    [
      {
        id: "shaft",
        material: "wood",
        transform: {
          position: { x: 0, y: 0, z: 0.14 },
          rotation: QUARTER_X,
        },
        kind: "capsule",
        radius: 0.004,
        halfLength: 0.17,
      },
    ],
    [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: 0.008, length: 0.06 },
      ),
      toolCaseContact(
        "tip",
        "surface",
        { x: 0, y: 0, z: 0.31 },
        { x: 0, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
      ),
    ],
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_X: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

/** The centre of the right hand's figure and its half size, in metres. */
const CENTRE = { x: -0.2, y: 1.25, z: 0.4 } as const;
const SIZE = 0.14;

/** Authored places of the beats: the first is the lowest, the last goes up, and those between go to the sides. */
const DOWN: Ictus = { inward: 0, up: -1 };
const INWARD: Ictus = { inward: 0.9, up: -0.4 };
const OUT: Ictus = { inward: -1, up: -0.3 };
const LIFT: Ictus = { inward: -0.2, up: 0.7 };

/** A bar of seven eighths felt in two, two and three. */
const SEVEN = [
  DOWN, { inward: -0.2, up: -0.6 }, INWARD, { inward: 0.6, up: -0.1 }, OUT, { inward: -0.7, up: 0 }, LIFT,
] as const satisfies readonly Ictus[];

/** Each bar as it is asked for and the places of its beats in their order. */
const BARS: readonly {
  readonly bar:
    | Pick<Extract<AutoMovieMotionHumanMusic.IConduct, { meter: "2/4" }>, "meter" | "down" | "up">
    | Pick<Extract<AutoMovieMotionHumanMusic.IConduct, { meter: "3/4" }>, "meter" | "down" | "out" | "up">
    | Pick<Extract<AutoMovieMotionHumanMusic.IConduct, { meter: "4/4" }>, "meter" | "down" | "inward" | "out" | "up">
    | Pick<Extract<AutoMovieMotionHumanMusic.IConduct, { ictuses: unknown }>, "ictuses">;
  readonly places: readonly Ictus[];
}[] = [
  { bar: { meter: "2/4", down: DOWN, up: LIFT }, places: [DOWN, LIFT] },
  { bar: { meter: "3/4", down: DOWN, out: OUT, up: LIFT }, places: [DOWN, OUT, LIFT] },
  { bar: { meter: "4/4", down: DOWN, inward: INWARD, out: OUT, up: LIFT }, places: [DOWN, INWARD, OUT, LIFT] },
  { bar: { ictuses: SEVEN }, places: SEVEN },
];

/** Synthetic authored conducting baton body mass. */
const DEFAULT_BATON_BODY: IAutoMovieBody = {
  mass: 0.015,
  centerOfMass: { x: 0, y: 0, z: 0.08 },
};
