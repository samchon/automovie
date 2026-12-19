import { AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRifle } from "../../../templates/firearm/rifle/AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A rifleman takes a percussion rifle in the trigger hand. Shouldered, both
 * hands hold it, the trigger hand by its grip and the other by its fore-end,
 * and it stays in both through the shot, or through a press whose cap fails.
 */
export function rifleFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "rifle-make-ready",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle()],
      composition: held().play({
        name: "makeReady",
        template: AutoMovieMotionHumanRifle.makeReady,
        params: { rifle: "rifle" },
      }).node,
      promises: [supported("makeReady", "ready")],
    },
    {
      name: "rifle-present",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle()],
      composition: held().play({
        name: "presentRifle",
        template: AutoMovieMotionHumanRifle.presentRifle,
        params: { rifle: "rifle" },
      }).node,
      promises: [
        supported("presentRifle", "presented"),
        {
          type: "meet",
          a: { type: "socket", socket: "gripLeft" },
          b: { type: "site", prop: "rifle", site: "foreEnd" },
          during: { type: "at", instants: [at("presentRifle", "presented")] },
        },
      ],
    },
    {
      name: "rifle-fire",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle()],
      composition: held()
        .play({
          name: "presentRifle",
          template: AutoMovieMotionHumanRifle.presentRifle,
          params: { rifle: "rifle" },
        })
        .play({
          name: "fireRifle",
          template: AutoMovieMotionHumanRifle.fireRifle,
          params: { rifle: "rifle" },
        }).node,
      promises: [
        {
          type: "order",
          instants: [at("presentRifle", "presented"), at("fireRifle", "break")],
        },
        supported("fireRifle", "risen"),
      ],
    },
    {
      name: "rifle-misfire",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle()],
      composition: held()
        .play({
          name: "presentRifle",
          template: AutoMovieMotionHumanRifle.presentRifle,
          params: { rifle: "rifle" },
        })
        .play({
          name: "misfireRifle",
          template: AutoMovieMotionHumanRifle.misfireRifle,
          params: { rifle: "rifle" },
        }).node,
      promises: [
        {
          type: "order",
          instants: [at("presentRifle", "presented"), at("misfireRifle", "misfire")],
        },
        supported("misfireRifle", "misfire"),
      ],
    },
  ];
}

/** The rifleman stands and takes the rifle by its grip in the right hand. */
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
      params: { prop: "rifle", handle: "grip", hand: "right", lift: 0 },
    });
}

/** The support hand holds the rifle at an instant of an action. */
function supported(
  action: string,
  event: string,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "leftHand",
    kind: "grip",
    with: "rifle",
    open: true,
    during: { type: "at", instants: [at(action, event)] },
  };
}

/** An event of the rifleman's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A percussion rifle lying at the right hand's reach. */
function rifle(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "rifle",
    AutoMovieArchetypeStagePercussionRifle.create(),
    { at: { x: -0.2, y: 1.0, z: 0.25 }, yaw: 0, fixed: false },
  );
}
