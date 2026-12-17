import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { performLayered } from "../../../internal/layered-action/performLayered";
import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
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
  const pole = requireArchetypeFixture(AutoMovieArchetypeVaultingPole.create());
  // The top grip's height on the pole, and a hand's width above it.
  const top: number = pole.affordance("topGrip").frame.translation.y + 0.05;
  return [
    {
      name: "custody-bend-pole",
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing(pole, top)],
      composition: taken().play(bendOf(planted(top, 0.96))).node,
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "pole", site: "tip" },
          b: { type: "world", point: planted(top, 0.96) },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "meet",
          a: { type: "site", prop: "pole", site: "topGrip" },
          b: { type: "socket", subject: "a", socket: "gripRight" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "pole",
          open: true,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "custody-bend-pole-beyond-its-length",
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing(pole, top)],
      composition: taken().play(bendOf(planted(top, 1 + FAR))).node,
      promises: [{ type: "refuse", axis: "plant" }],
    },
  ];
}

/** The right hand takes the pole by its top grip, as it stands. */
function taken(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "pole", handle: "topGrip", hand: "right", lift: 0 },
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
  return performLayered<"start" | "approach" | "bend" | "relax" | "end">(
    context,
    {
      timing: {
        phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "bend", length: bend, fixed: true, event: false },
        ],
        names: { end: "relax" },
      },
      limbs: [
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
      family: "bend",
      decisive: "relax",
    },
  );
}

/** The pole stands before the right hand with its top grip at the hand. */
function standing(
  model: Parameters<typeof AutoMovieMotionHumanObject.prop>[1],
  top: number,
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop("pole", model, {
    at: { x: -0.2, y: GRIP_HEIGHT - top, z: 0.3 },
    yaw: 0,
  });
}

/**
 * The tip's plant: straight below the top grip by this share of the pole's
 * length, so the chord is shorter than the pole and the hinges must bend.
 */
function planted(top: number, share: number): IAutoMovieVector3 {
  return { x: -0.2, y: GRIP_HEIGHT - top * share, z: 0.3 };
}

/** The height of the top grip over the floor, in metres: a hand held ahead. */
const GRIP_HEIGHT: number = 1;

/** The share of the pole's length the plant lies beyond what it can reach. */
const FAR: number = 0.5;
