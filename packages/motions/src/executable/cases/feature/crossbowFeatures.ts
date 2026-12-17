import { AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanCrossbow } from "../../../templates/siege/AutoMovieMotionHumanCrossbow";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A crossbowman takes the crossbow by its grip, brings it to the line of aim
 * and shoots: the trigger hand keeps the grip through the aim and the kick.
 */
export function crossbowFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "crossbow-aim",
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      composition: held().play({
        name: "aim",
        template: AutoMovieMotionHumanCrossbow.aim,
        params: { crossbow: "crossbow" },
      }).node,
      promises: [gripped("aim", "aimed")],
    },
    {
      name: "crossbow-shoot",
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      composition: held()
        .play({
          name: "aim",
          template: AutoMovieMotionHumanCrossbow.aim,
          params: { crossbow: "crossbow" },
        })
        .play({
          name: "shoot",
          template: AutoMovieMotionHumanCrossbow.shoot,
          params: { crossbow: "crossbow" },
        }).node,
      promises: [
        {
          type: "order",
          instants: [at("aim", "aimed"), at("shoot", "break"), at("shoot", "risen")],
        },
        gripped("shoot", "risen"),
      ],
    },
  ];
}

/** The crossbowman stands and takes the crossbow by its grip in the right hand. */
function held(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "crossbow", handle: "grip", hand: "right", lift: 0 },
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

/** A stock bow lying at the right hand's reach. */
function crossbow(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "crossbow",
    requireArchetypeFixture(
      AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }),
    ),
    { at: { x: -0.2, y: 0.9, z: 0.1 }, yaw: 0, fixed: false },
  );
}
