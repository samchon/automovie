import { AutoMovieGeometrySpace } from "@automovie/geometry";
import { AutoMovieArchetypeCane } from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanLocomotion } from "../../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Starts, stops, turns and changes of direction on a level floor: each action
 * leaves the body standing where it was sent, and each one's own events come in
 * the order its law states.
 */
export function locomotionFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["walk", "run"] as const).map(
      (mode): IMotionFeatureCase =>
        stands(
          `travel-${mode}`,
          AutoMovieMotionHumanChain.subject("a").play({
            name: "travel",
            template: AutoMovieMotionHumanLocomotion.travel,
            params: { mode, path: [AHEAD], seconds: 6 },
          }),
          AHEAD,
          ["move", "arrive"],
        ),
    ),
    stands(
      "travel-backpedal",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "travel",
        template: AutoMovieMotionHumanLocomotion.travel,
        params: { mode: "backpedal", path: [BEHIND], seconds: 6 },
      }),
      BEHIND,
      ["move", "arrive"],
    ),
    stands(
      "navigate",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "navigate",
        template: AutoMovieMotionHumanLocomotion.navigate,
        params: { floor: floor(), to: ACROSS, seconds: 8 },
      }),
      ACROSS,
      ["move", "arrive"],
    ),
    stands(
      "turn-in-place",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "turnInPlace",
        template: AutoMovieMotionHumanLocomotion.turnInPlace,
        params: { facing: { type: "yaw", yaw: 90 }, seconds: 4 },
      }),
      HERE,
      ["move", "arrive"],
    ),
    stands(
      "side-shuffle",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "sideShuffle",
        template: AutoMovieMotionHumanLocomotion.sideShuffle,
        params: { travel: SIDE, leadSeconds: 0.5, followSeconds: 0.5 },
      }),
      SIDE,
      ["follow", "step1"],
      "step1",
    ),
    stands(
      "crouch-walk",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "crouchWalk",
        template: AutoMovieMotionHumanLocomotion.crouchWalk,
        params: {
          target: world(AHEAD),
          pelvis: -0.15,
          seconds: 6,
        },
      }),
      AHEAD,
      ["move", "arrive"],
    ),
    {
      ...stands(
        "route-with-stop",
        AutoMovieMotionHumanChain.subject("a").play({
          name: "routeWithStop",
          template: AutoMovieMotionHumanLocomotion.routeWithStop,
          params: {
            target: world(AHEAD),
            stop: world(HALFWAY),
            firstSeconds: 4,
            secondSeconds: 4,
          },
        }),
        AHEAD,
        ["resume", "arrive"],
      ),
      promises: [
        { type: "order", instants: ["resume", "arrive"] },
        {
          type: "meet",
          a: { type: "joint", bone: "hips" },
          b: { type: "world", point: HALFWAY },
          during: { type: "at", instants: ["resume"] },
          on: "floor",
        },
        meetsAt(AHEAD, "arrive"),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "locomotion-aid-walk",
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop(
          "cane",
          requireArchetypeFixture(AutoMovieArchetypeCane.create()),
          { at: CANE, yaw: 0 },
        ),
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "aidWalk",
        template: AutoMovieMotionHumanLocomotion.aidWalk,
        params: {
          kind: "cane",
          prop: "cane",
          stations: [{ x: 0, z: 1.5, duration: 4 }],
        },
      }).node,
      promises: [
        { type: "order", instants: ["aidReady", "aidPlant1"] },
        {
          type: "meet",
          a: { type: "socket", socket: "gripRight" },
          b: { type: "site", prop: "cane", site: "grip" },
          during: { type: "at", instants: ["aidReady"] },
        },
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** An action that ends with the hips over `at`, its events in the given order. */
function stands(
  label: string,
  chain: AutoMovieMotionHumanChain,
  at: IAutoMovieVector3,
  events: readonly [string, string],
  decisive: string = "arrive",
): IMotionFeatureCase {
  return {
    name: `locomotion-${label}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain.node,
    promises: [
      { type: "order", instants: events },
      meetsAt(at, decisive),
      { type: "end", base: "standing" },
    ],
  };
}

/** The hips stand over a world point, on the floor, at an event. */
function meetsAt(point: IAutoMovieVector3, event: string): IMotionFeaturePromise {
  return {
    type: "meet",
    a: { type: "joint", bone: "hips" },
    b: { type: "world", point },
    during: { type: "at", instants: [event] },
    on: "floor",
  };
}

/** A floor point as a frame target. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** A floor 4 m by 6 m with a solid across the straight line to `ACROSS`. */
function floor(): IAutoMovieMotionHumanWalkableFloor {
  const corners = (
    x: readonly [number, number],
    z: readonly [number, number],
  ): IAutoMovieVector3[] => [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[1] },
    { x: x[0], y: 0, z: z[1] },
  ];
  return {
    area: {
      outer: AutoMovieGeometrySpace.footprintRing(corners([-2, 2], [-1, 5])),
      holes: [],
    },
    obstacles: [{ footprint: corners([-0.5, 0.5], [1.5, 2.5]), top: 1 }],
  };
}

/** The floor points the actions go to, in world metres. */
const HERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const HALFWAY: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -2 };
const ACROSS: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const SIDE: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0 };

/** The cane stands on its tip within the right hand's reach. */
const CANE: IAutoMovieVector3 = { x: -0.25, y: 0, z: 0.2 };
