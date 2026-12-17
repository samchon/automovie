import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A hand sent to a low place keeps both feet where they stand and lowers the
 * body to it, so the grip meets the handle; a place beyond the body's reach is
 * refused with the axis that names it.
 */
export function reachFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...BODIES.map(
      (body): IMotionFeatureCase => ({
        name: `reach-low-${body}`,
        performers: [{ subject: "a", body }],
        props: [crate(LOW)],
        composition: takeByHandle(),
        promises: [
          {
            type: "meet",
            a: { type: "site", prop: "load", site: "right" },
            b: { type: "socket", subject: "a", socket: "gripRight" },
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          {
            type: "contact",
            part: "rightHand",
            kind: "grip",
            with: "load",
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          // The handle lies below a hand hanging at the side, so the pelvis ends
          // lower than it began, by more than the measuring tolerance.
          {
            type: "travel",
            point: { type: "joint", subject: "a", bone: "hips" },
            from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" },
            measure: "height",
            maximum: -AutoMovieCoreFilmTolerance.SITE,
          },
          // Both feet stay where they stood, from the first second to the last.
          ...(["leftFoot", "rightFoot"] as const).map(
            (bone): IMotionFeaturePromise => ({
              type: "travel",
              point: { type: "joint", subject: "a", bone },
              from: { type: "film", bound: "start" },
              to: { type: "film", bound: "end" },
              measure: "floor",
              maximum: AutoMovieCoreFilmTolerance.SITE,
            }),
          ),
        ],
      }),
    ),
    {
      name: "reach-beyond-the-arm",
      performers: [{ subject: "a", body: "m-average" }],
      props: [crate(FAR)],
      composition: takeByHandle(),
      promises: [{ type: "refuse", axis: "leans[0].goal.target" }],
    },
  ];
}

/** Stand, then take the crate by its right handle without lifting it. */
function takeByHandle(): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "load", handle: "right", hand: "right", lift: 0 },
    }).node;
}

/** An empty carton with two side handles on the floor at a place. */
function crate(at: IAutoMovieVector3): IAutoMovieMotionHumanProp {
  const bands = AutoMovieArchetypeBox.BANDS;
  return AutoMovieMotionHumanObject.prop(
    "load",
    requireArchetypeFixture(
      AutoMovieArchetypeBox.create({
        sideHandles: true,
        width: bands.width.minimum,
        height: bands.height.minimum,
        depth: bands.depth.minimum,
      }),
    ),
    { at, yaw: 0 },
  );
}

/** The small, the average and the tall person of the body sweep. */
const BODIES: readonly string[] = ["f-small", "m-average", "m-tall"];

/** The crate stands on the floor, a stride to the front and to the side. */
const LOW: IAutoMovieVector3 = { x: -0.2, y: 0, z: 0.35 };

/** The crate stands three metres away, past any stride the stance allows. */
const FAR: IAutoMovieVector3 = { x: -0.2, y: 0, z: 3 };
