import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Ground that is not a plain level floor: a walk through a medium ends on the
 * point it was sent to, and a flight of stairs ends with both feet bearing on
 * its last tread.
 */
export function terrainFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(
      [
        ["firm", undefined],
        ["water", [{ type: "water", depth: 0.2 }]],
        ["sand", [{ type: "sand", depth: 0.05 }]],
      ] as const
    ).map(
      ([label, medium]): IMotionFeatureCase => ({
        name: `terrain-medium-walk-${label}`,
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "mediumWalk",
          template: AutoMovieMotionHumanTerrain.mediumWalk,
          params: medium === undefined ? { to: AHEAD } : { to: AHEAD, medium },
        }).node,
        promises: [
          {
            type: "meet",
            a: { type: "joint", bone: "hips" },
            b: { type: "world", point: AHEAD },
            during: { type: "at", instants: ["arrived"] },
            on: "floor",
            within: 0.02,
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(
      [
        ["up", { count: 4, direction: "up" }],
        ["down", { count: 4, direction: "down" }],
        ["up-step-by-step", { count: 4, direction: "up", pattern: "stepByStep" }],
      ] as const
    ).map(
      ([label, params]): IMotionFeatureCase => ({
        name: `terrain-climb-stairs-${label}`,
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "climbStairs",
          template: AutoMovieMotionHumanTerrain.climbStairs,
          params,
        }).node,
        promises: [
          {
            type: "order",
            instants: ["toeOff1", "treadContact1", "arrived"],
          },
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "plant",
              open: true,
              during: { type: "at", instants: ["arrived"] },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** The floor point the medium walks go to, 4 m ahead of the origin. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
