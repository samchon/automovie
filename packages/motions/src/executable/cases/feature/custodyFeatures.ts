import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface ICustodyStage {
  pole?: Omit<AutoMovieArchetypeVaultingPole.IParams, "location" | "id"> & { seed?: number };
}

/**
 * A held, hinged pole bends between a planted tip and the top hand: the tip
 * stays on its plant, the pole runs through the top hand and stays held, and a
 * plant farther than the pole is long is refused on `plant`.
 */
export function custodyFeatures(stage: ICustodyStage = {}): readonly IMotionFeatureCase[] {
  function poleCase(
    name: string,
    share: number,
    promises: (plant: () => IAutoMovieVector3) => IMotionFeatureCase["promises"],
  ): IMotionFeatureCase {
    let resolvedPlant: IAutoMovieVector3 | undefined;
    return {
      name,
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 35, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: taken(),
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const spec = stage.pole ?? DEFAULT_POLE;
        const { seed, ...rest } = spec;
        const location = { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 44, column: 9 };
        const model = AutoMovieArchetypeVaultingPole.create({ ...rest, id: "pole", location }, seed);
        return {
          model,
          site: "topGrip",
          place: (topGrip) => {
            const top = topGrip.y + 0.05;
            resolvedPlant = planted(top, share);
            return { props: [standing(model, top)] };
          },
          continueWith: (track, topGrip) => {
            const top = topGrip.y + 0.05;
            resolvedPlant = planted(top, share);
            return track.play(bendOf(resolvedPlant));
          },
        };
      },
      promises: promises(() => {
        if (resolvedPlant === undefined) throw new Error("Pole topGrip placement has not been resolved.");
        return resolvedPlant;
      }),
    };
  }
  return [
    poleCase("custody-bend-pole", 0.96, (plant) => [
      {
        type: "meet",
        a: { type: "site", prop: "pole", site: "tip" },
        b: { type: "world", get point() { return plant(); } },
        during: BENDING,
      },
      {
        type: "meet",
        a: { type: "site", prop: "pole", site: "topGrip" },
        b: { type: "socket", subject: "a", socket: "gripRight" },
        during: BENDING,
      },
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "pole",
        open: true,
        during: BENDING,
      },
    ]),
    poleCase("custody-bend-pole-beyond-its-length", 1 + FAR, () => [
      { type: "refuse", axis: "groups[1][0].props.plant" },
    ]),
  ];
}

/** The right hand takes the pole by its top grip, as it stands. */
function taken(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 101, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 106, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "pole", handle: "topGrip", hand: "right", lift: 0, reach: 0.35, gripClosed: 0 }),
    });
}

/** A template that bends the held pole on a tip planted at a point. */
function bendOf(plant: IAutoMovieVector3): AutoMovieMotionHumanChainCore.IProps {
  return {
    id: "bend",
    name: "bend",
    location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 116, column: 5 },
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "limbs", over: ["base"] }],
      policy: { family: "bend", decisive: "relax" },
    },
    binding: {
      timing: {
        phases: [
          { name: "approach", length: 0.4, fixed: true, event: false },
          { name: "bend", length: 0.6, fixed: true },
        ],
        names: { end: "relax" },
      },
      groups: { limbs: [
        AutoMovieMotionHumanCustody.bend({
          prop: "pole",
          side: "right",
          plant: {
            type: "world",
            transform: {
              position: plant,
              rotation: IDENTITY,
            },
          },
          start: "bend",
          end: "end",
        }),
      ] },
    },
  };
}

/** The pole stands before the right hand with its top grip at the hand. */
function standing(
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
  top: number,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "pole",
    location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 158, column: 5 },
    subject: model,
    frame: { position: { x: -0.2, y: GRIP_HEIGHT - top, z: 0.3 }, rotation: IDENTITY },
  });
}

/**
 * The tip's plant: straight below the top grip by this share of the pole's
 * length, so the chord is shorter than the pole and the hinges must bend.
 */
function planted(top: number, share: number): IAutoMovieVector3 {
  return { x: -0.2, y: GRIP_HEIGHT - top * share, z: 0.3 };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** From the bend's start to the film's end. */
const BENDING: IMotionFeatureCase.Span = {
  type: "between",
  from: { type: "event", subject: "a", event: "bend", action: "bend" },
  to: { type: "film", bound: "end" },
};

/** The height of the top grip over the floor, in metres: a hand held ahead. */
const GRIP_HEIGHT: number = 1;

/** The share of the pole's length the plant lies beyond what it can reach. */
const FAR: number = 0.5;

const DEFAULT_POLE: NonNullable<ICustodyStage["pole"]> = {
  series: "305",
  hold: 0.25,
  spacing: 0.5,
  diameter: 0.035,
  mass: 2.2,
  handLength: 0.19,
  seed: 1,
};
