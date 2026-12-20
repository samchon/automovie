import type {
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

export interface ITerrainStage {
  stairs?: IAutoMovieMotionHumanClimbStairs.ISteps;
  allFours?: {
    standingDuration: number;
    allFoursDuration: number;
    bear: number;
  };
}

/**
 * Ground that is not a plain level floor: a walk through a medium ends on the
 * point it was sent to, and a flight of stairs ends with both feet bearing on
 * its last tread.
 */
export function terrainFeatures(stage: ITerrainStage = {}): readonly IMotionFeatureCase[] {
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
        location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 39, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "mediumWalk",
          location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 43, column: 11 },
          ...AutoMovieMotionHumanTerrain.mediumWalk(medium === undefined ? { to: AHEAD } : { to: AHEAD, medium }),
        }),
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
        location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 68, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "climbStairs",
            location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 73, column: 13 },
            ...AutoMovieMotionHumanTerrain.climbStairs({
              ...params,
              steps: need(stage.stairs, "Stair climbing needs step period, swing, settle, clearance and edge setback."),
            }),
          });
        },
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
    ...(
      [
        ["level", false],
        ["glide", true],
      ] as const
    ).map(
      ([label, slide]): IMotionFeatureCase => ({
        name: `terrain-traverse-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 106, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "traverse",
          location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 110, column: 11 },
          ...AutoMovieMotionHumanTerrain.traverse({
            steps: [
              step("left", 0.4, 0.6),
              step("right", 0.8, 0.6),
              { ...step("left", 1.2, 0.6), slide },
            ],
            settle: 0.5,
          }),
        }),
        promises: [
          { type: "order", instants: ["footfall1", "footfall2", "arrived"] },
          {
            type: "travel",
            point: { type: "joint", bone: "hips" },
            from: "footfall1",
            to: "arrived",
            measure: "floor",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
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
    {
      // The body is carried from standing onto hands and knees: the hands and
      // knees bear where the second stance holds, and the feet bear no more.
      name: "terrain-support-all-fours",
      location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 147, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const spec = need(
          stage.allFours,
          "Support transfer to all fours needs stance durations and bear transfer timing.",
        );
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "support",
          location: { file: "packages/motions/src/executable/cases/feature/terrainFeatures.ts", line: 156, column: 11 },
          ...AutoMovieMotionHumanTerrain.support({
            stances: [
              {
                contacts: [
                  { part: "leftFoot", kind: "bear" },
                  { part: "rightFoot", kind: "bear" },
                ],
                duration: spec.standingDuration,
                event: "standing",
              },
              {
                contacts: [
                  { part: "leftHand", kind: "bear" },
                  { part: "rightHand", kind: "bear" },
                  { part: "leftKnee", kind: "bear" },
                  { part: "rightKnee", kind: "bear" },
                ],
                duration: spec.allFoursDuration,
                bear: spec.bear,
                event: "allFours",
              },
            ],
          }),
        });
      },
      promises: [
        { type: "order", instants: ["standing", "allFours"] },
        // A knee bears through its lower leg.
        ...(["leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: ["allFours"] },
          }),
        ),
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: false,
            during: { type: "at", instants: ["allFours"] },
          }),
        ),
      ],
    },
  ];
}

/** One footfall of a level traverse, `z` metres ahead of the origin. */
function step(
  side: "left" | "right",
  z: number,
  seconds: number,
): AutoMovieMotionHumanTerrain.ITraverseStep & { slide?: boolean } {
  return {
    side,
    seconds,
    target: {
      type: "world",
      transform: {
        position: { x: side === "left" ? 0.1 : -0.1, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}

/** The floor point the medium walks go to, 4 m ahead of the origin. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
