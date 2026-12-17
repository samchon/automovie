import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartBalanceLeanInto,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhasesSplit,
} from "@automovie/interface";

import { LOADED_WALK } from "./LOADED_WALK";
import { LOADED_WALK_SPEEDS } from "./LOADED_WALK_SPEEDS";

/** Walk to a floor point with a bag, a box, a child on the hip or a cart. */
export function prepareHumanLoadedWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams>,
): ReturnType<typeof LOADED_WALK> {
  const params: IAutoMovieMotionHumanCarry.IParams = context.params;
  const { to, prop, load = 0.1, pace, manner }: IAutoMovieMotionHumanCarry.IWalk = params;
  const walk: IAutoMovieMotionHumanPartTravel<Instant> = {
    type: "travel",
    props: {
      target: {
        type: "world",
        transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      arrivalFacing: "path",
      ...(pace === undefined ? {} : { pace }),
      ...(manner === undefined ? {} : { manner }),
      // A pushed load rolls on its wheels.
      ...(params.kind === "push"
        ? {}
        : { load: { share: load, speeds: LOADED_WALK_SPEEDS } }),
      start: "start",
      end: "end",
    },
  };
  // The load settles in at most half of the walk.
  const clock: Omit<IAutoMovieMotionHumanPhasesSplit, "take"> = {
    type: "split",
    of: { type: "operation", operation: walk },
    lead: { type: "default", key: "carry.ramp" },
    most: 0.5,
  };
  const held: IHeld = hold(params, load);
  return LOADED_WALK(context, {
    timing: {
      phases: [
        {
          name: "lift",
          length: { ...clock, take: "lead" },
          fixed: true,
          event: false,
        },
        { name: "held", length: { ...clock, take: "rest" }, fixed: true },
      ],
    },
    operands: [walk],
    groups: [held.parts],
    yields: held.yields,
  });

  /** The hands on the load, where it is carried, and the lean it asks. */
  function hold(
    params: IAutoMovieMotionHumanCarry.IParams,
    share: number,
  ): IHeld {
    switch (params.kind) {
      case "oneHand":
        return beside(params.hand, share, {
          type: "reachArm",
          props: {
            side: params.hand,
            stages: [
              {
                type: "goal",
                start: "held",
                goal: {
                  effector: { type: "hand", side: params.hand, surface: "grip" },
                  target: { type: "place", name: "hang", side: params.hand },
                  // The load pulls the arm straight and swings a little about its place.
                  margin: { type: "share", share: 1 },
                  tolerance: {
                    position: {
                      type: "ball",
                      radius: { shares: { handBreadth: 0.5 } },
                    },
                  },
                },
              },
            ],
            recourse: [],
            shape: "fist",
          },
        });
      case "hip":
        return beside(params.hand, share, {
          type: "reachArm",
          props: {
            side: params.hand,
            stages: [
              {
                type: "goal",
                start: "held",
                goal: {
                  effector: { type: "hand", side: params.hand, surface: "palm" },
                  target: seat(params.hand),
                },
              },
            ],
            recourse: [],
          },
        });
      case "twoHands":
        return {
          parts: [
            {
              type: "custodyShare",
              props: {
                prop,
                holders: [
                  { side: "left", site: params.leftSite },
                  { side: "right", site: params.rightSite },
                ],
                path: [
                  { time: "held", pose: FRONT },
                  { time: "end", pose: FRONT },
                ],
                frame: { type: "root" },
                recourse: [],
              },
            },
            lean(share),
          ],
          yields: ["head"],
        };
      case "push":
        return {
          parts: [
            {
              type: "custodyPush",
              props: {
                carrier: prop,
                handles: [
                  { side: "left", site: params.leftSite },
                  { side: "right", site: params.rightSite },
                ],
                direction: "push",
                resistance: {
                  type: "weight",
                  load: { share },
                  coefficient: { type: "default", key: "carry.rolling" },
                },
                start: "start",
                end: "end",
              },
            },
          ],
          yields: ["head"],
        };
    }
  }

  /** One arm on a load at that side, the other arm free. */
  function beside(
    side: AutoMovieHumanSide,
    share: number,
    arm: IAutoMovieMotionHumanOperand<Instant>,
  ): IHeld {
    return {
      parts: [
        arm,
        {
          type: "custodyCarry",
          props: { prop, sides: [side], start: "start", end: "end" },
        },
        lean(share),
      ],
      yields: side === "left"
        ? ["head", "rightArm", "rightHand"]
        : ["head", "leftArm", "leftHand"],
    };
  }

  /** The trunk tips away from the load's weight. */
  function lean(share: number): IAutoMovieMotionHumanPartBalanceLeanInto<Instant> {
    return {
      type: "balanceLeanInto",
      props: {
        force: { type: "weight", share, at: [{ type: "root", entity: prop }] },
        start: "start",
        end: "end",
        by: "trunk",
      },
    };
  }
}

/** Before the hips at waist height, where a box is carried in both hands. */
const FRONT: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "root" },
  y: { shares: { waistHeight: 1 } },
  z: {
    shares: { upperArm: 1, forearm: 1 },
    factor: { type: "default", key: "carry.boxReach" },
  },
};

/** The underside of a child's seat, beside the thigh and before the hip joint. */
function seat(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  const hip: IAutoMovieMotionFrameTarget = { type: "link", link: `${side}UpperLeg` };
  return {
    type: "proportional",
    of: { type: "root" },
    x: {
      from: hip,
      shares: side === "left"
        ? { thighRadius: 1, hand: 0.5 }
        : { thighRadius: -1, hand: -0.5 },
    },
    y: { from: hip },
    z: {
      from: hip,
      shares: { upperArm: 1, forearm: 1 },
      factor: { type: "default", key: "carry.hipAhead" },
    },
    facing: { z: { x: 0, y: 0, z: 1 }, y: { x: 0, y: -1, z: 0 } },
  };
}

/** The instants of the walk. */
type Instant = "lift" | "held" | "start" | "end";

/** A way of holding the load. */
interface IHeld {
  /** The operations over the walk. */
  parts: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /** The channels another action may take. */
  yields: IAutoMovieMotionHumanBinding<"lift" | "held">["yields"];
}
