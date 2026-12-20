import { AutoMovieArchetypeStageBallProp } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanJuggling } from "../../../templates/activity/exercise/AutoMovieMotionHumanJuggling";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Juggling two balls in the siteswap `31` (two props: 3 + 1 over 2): each hand takes its ball,
 * the first throw is at `juggling`, and the act is performed for the seconds
 * it was given, each hand holding its ball when the first throw starts.
 */
export function jugglingFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "juggling-two-balls-31",
      performers: [{ subject: "a", body: "m-average" }],
      props: [ball("ballRight", -0.2), ball("ballLeft", 0.2)],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "takeRight",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "ballRight", handle: "body", hand: "right", lift: 0 },
        })
        .play({
          name: "takeLeft",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "ballLeft", handle: "body", hand: "left", lift: 0 },
        })
        .play({
          name: "juggle",
          template: AutoMovieMotionHumanJuggling.juggle,
          params: {
            pattern: "31",
            height: 0.5,
            throws: 6,
            props: ["ballRight", "ballLeft"],
            lead: "right",
            prepare: 0.5,
            perform: PERFORM,
          },
        }).node,
      promises: [
        { type: "order", instants: [at("juggling"), at("relax")] },
        {
          type: "last",
          from: at("juggling"),
          to: at("relax"),
          minimum: PERFORM - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        grip("rightHand", "ballRight"),
        grip("leftHand", "ballLeft"),
      ],
    },
  ];
}

/** Each hand holds its ball when the first throw starts. */
function grip(
  part: "leftHand" | "rightHand",
  prop: string,
): IMotionFeaturePromise {
  return {
    type: "contact",
    part,
    kind: "grip",
    with: prop,
    open: true,
    during: { type: "at", instants: [at("juggling")] },
  };
}

/** An event of the juggling act. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "juggle" };
}

/** A ball lying at the hand's reach, `x` metres to its side. */
function ball(subject: string, x: number): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    requireArchetypeFixture(AutoMovieArchetypeStageBallProp.create({ id: subject })),
    { at: { x, y: 0.9, z: 0.1 }, yaw: 0, fixed: false },
  );
}

/** Seconds from the first throw through the final catch. */
const PERFORM: number = 3;
