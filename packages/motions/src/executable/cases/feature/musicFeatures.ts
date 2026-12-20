import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A held baton beats a bar: its ictuses come in order, the point travels from
 * one to the next and the hand keeps the grip.
 */
export function musicFeatures(): readonly IMotionFeatureCase[] {
  return METERS.map(([meter, beats]): IMotionFeatureCase => {
    const ictuses: string[] = Array.from(
      { length: beats },
      (_, i) => `beat.${i + 1}`,
    );
    return {
      name: `music-conduct-${beats}-beats`,
      location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 27, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [baton()],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 33, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "take",
          location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 38, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "baton", handle: "grip", hand: "right", lift: 0 }),
        })
        .play({
          id: "conduct",
          location: { file: "packages/motions/src/executable/cases/feature/musicFeatures.ts", line: 43, column: 11 },
          ...AutoMovieMotionHumanMusic.conduct({ baton: "baton", meter, bars: 1, bpm: 96 }),
        }),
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
function baton(): IAutoMovieMotionHumanProp {
  return {
    subject: "baton",
    frame: {
      position: { x: -0.22, y: 0.95, z: 0.15 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "shaft",
        material: "wood",
        transform: {
          position: { x: 0, y: 0, z: 0.14 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
            x: 1,
            y: 0,
            z: 0,
          })(90),
        },
        kind: "capsule",
        radius: 0.004,
        halfLength: 0.17,
      },
    ],
    affordances: [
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
  };
}

/** Each meter and its beats in a bar. */
const METERS: readonly (readonly [
  IAutoMovieMotionHumanConduct.Meter,
  number,
])[] = [
  ["2/4", 2],
  ["3/4", 3],
  ["4/4", 4],
];
