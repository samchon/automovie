import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Ictus = IAutoMovieMotionHumanInstrumentStroke.IIctus;
type ConductBase = Pick<Parameters<typeof AutoMovieMotionHumanMusic.conduct>[0], "frame" | "size" | "rise" | "lead">;

interface IMusicStage {
  baton?: IAutoMovieBody;
  conduct?: ConductBase & {
    down: Ictus;
    up: Ictus;
    out: Ictus;
    inward: Ictus;
  };
}

/**
 * A held baton beats a bar: its ictuses come in order, the point travels from
 * one to the next and the hand keeps the grip.
 */
export function musicFeatures(stage: IMusicStage = {}): readonly IMotionFeatureCase[] {
  return METERS.map((meter): IMotionFeatureCase => {
    const beats: number = meter.length;
    const ictuses: string[] = meter.map((_, i) => `beat.${i + 1}`);
    return {
      name: `music-conduct-${beats}-beats`,
      location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 44, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [baton(stage.baton ?? DEFAULT_BATON_BODY)];
      },
      get composition() {
        const { frame, size, rise, lead, ...points } = stage.conduct ?? DEFAULT_CONDUCT;
        const [first, second, ...rest] = meter;
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 61, column: 13 },
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play({
            id: "take",
            location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 66, column: 13 },
            ...AutoMovieMotionHumanHandling.pickUp({ prop: "baton", handle: "grip", hand: "right", lift: 0.05, reach: 0.35, gripClosed: 0.12, liftOff: 0.15, lifted: 0.2 }),
          })
          .play({
            id: "conduct",
            location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 71, column: 13 },
            ...AutoMovieMotionHumanMusic.conduct({
              baton: "baton", bars: 1, bpm: 96, frame, size, rise, lead,
              ictuses: [points[first], points[second], ...rest.map((name) => points[name])],
            }),
          });
      },
      promises: [
        { type: "order", instants: ictuses },
        ...ictuses.slice(1).map(
          (ictus, i): IMotionFeaturePromise => ({
            type: "travel",
            point: { type: "site", prop: "baton", site: "tip" },
            from: ictuses[i]!,
            to: ictus,
            measure: "distance",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          }),
        ),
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
      location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 106, column: 5 },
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

type Beat = "down" | "inward" | "out" | "up";

/** The beats of one bar each, in order; the last bar groups seven beats as two, two and three. */
const METERS: readonly (readonly [Beat, Beat, ...Beat[]])[] = [
  ["down", "up"],
  ["down", "out", "up"],
  ["down", "inward", "out", "up"],
  ["down", "up", "down", "up", "down", "out", "up"],
];

/** Synthetic authored conducting baton body mass. */
const DEFAULT_BATON_BODY: IAutoMovieBody = {
  mass: 0.015,
  centerOfMass: { x: 0, y: 0, z: 0.08 },
};

/** Synthetic authored frontal conducting frame and beat ictuses. */
const DEFAULT_CONDUCT_FRAME = {
  type: "world" as const,
  transform: {
    position: { x: -0.2, y: 1.25, z: 0.4 },
    rotation: IDENTITY,
  },
};

const DEFAULT_CONDUCT: NonNullable<IMusicStage["conduct"]> = {
  frame: {
    left: {
      type: "world",
      transform: { position: { x: 0.2, y: 1.25, z: 0.4 }, rotation: IDENTITY },
    },
    right: DEFAULT_CONDUCT_FRAME,
  },
  size: 0.14,
  rise: 0.35,
  lead: 0.45,
  down: { inward: 0, up: -0.1 },
  inward: { inward: 0.12, up: -0.02 },
  out: { inward: -0.14, up: 0.02 },
  up: { inward: -0.04, up: 0.14 },
};
