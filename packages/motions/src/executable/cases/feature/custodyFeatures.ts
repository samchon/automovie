import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held, hinged pole bends between a planted tip and the top hand: the tip
 * stays on its plant, the pole runs through the top hand and stays held, and a
 * plant farther than the pole is long is refused on `plant`.
 */
export function custodyFeatures(): readonly IMotionFeatureCase[] {
  const pole = AutoMovieArchetypeVaultingPole.create();
  // The top grip's height on the pole, and a hand's width above it.
  const top: number = pole.affordance("topGrip").frame.translation.y + 0.05;
  return [
    {
      name: "custody-bend-pole",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 33, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing(pole, top)],
      composition: taken().play(bendOf(planted(top, 0.96))),
      promises: [
        // While it bends, the tip stays on its plant, the top grip stays in
        // the hand and the grip stays open: the pole is shorter than a
        // straight run from the hand to the plant would need, so it bends.
        {
          type: "meet",
          a: { type: "site", prop: "pole", site: "tip" },
          b: { type: "world", point: planted(top, 0.96) },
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
      ],
    },
    {
      name: "custody-bend-pole-beyond-its-length",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 65, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing(pole, top)],
      composition: taken().play(bendOf(planted(top, 1 + FAR))),
      promises: [{ type: "refuse", axis: "groups[1][0].props.plant" }],
    },
  ];
}

/** The right hand takes the pole by its top grip, as it stands. */
function taken(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 79, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 84, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "pole", handle: "topGrip", hand: "right", lift: 0 }),
    });
}

/** A template that bends the held pole on a tip planted at a point. */
function bendOf(plant: IAutoMovieVector3): {
  name: "bend";
  template: typeof bendPole;
  params: IBendParams;
} {
  return {
    name: "bend",
    template: bendPole,
    params: { plant, approach: 0.4, bend: 0.6 },
  };
}

/** What the test template reads. */
interface IBendParams {
  /** World metres where the tip is planted. */
  plant: IAutoMovieVector3;

  /** Seconds before the bend. */
  approach: number;

  /** Seconds the bend lasts. */
  bend: number;
}

/**
 * Bend the pole held in the right hand on a plant, as a production would build
 * the template from the public `Custody.bend` declaration.
 */
function bendPole(
  context: IAutoMovieMotionHumanActionContext<IBendParams>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const { plant, approach, bend }: IBendParams = context.params;
  return layers(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "bend", length: bend, fixed: true, event: false },
      ],
      names: { end: "relax" },
    },
    groups: [
      [],
      [
        AutoMovieMotionHumanCustody.bend({
          prop: "pole",
          side: "right",
          plant: {
            type: "world",
            transform: {
              position: plant,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          start: "bend",
          end: "end",
        }),
      ],
      [],
    ] as never,
    family: "bend",
    decisive: "relax",
  } as never);
}

/**
 * The three layers a production declares with the public compiler: the body,
 * the limbs and the effects, each over the ones before it.
 */
const layers = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [
    { type: "inputs", index: 0, over: [0] },
    { type: "inputs", index: 1, over: [0, 1] },
    { type: "inputs", index: 2, over: [0, 1, 2] },
  ],
  policy: {},
});

/** The pole stands before the right hand with its top grip at the hand. */
function standing(
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
  top: number,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "pole",
    location: { file: "packages/motions/src/executable/cases/feature/custodyFeatures.ts", line: 181, column: 5 },
    subject: model,
    frame: { position: { x: -0.2, y: GRIP_HEIGHT - top, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/**
 * The tip's plant: straight below the top grip by this share of the pole's
 * length, so the chord is shorter than the pole and the hinges must bend.
 */
function planted(top: number, share: number): IAutoMovieVector3 {
  return { x: -0.2, y: GRIP_HEIGHT - top * share, z: 0.3 };
}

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
