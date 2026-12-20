import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanBalanceWalk } from "../../../templates/activity/exercise/AutoMovieMotionHumanBalanceWalk";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A line walk puts each foot down on the line in turn, carries the body along
 * it and ends standing on both feet.
 */
export function lineWalkFeatures(): readonly IMotionFeatureCase[] {
  const fall = (side: AutoMovieHumanSide, time: string, z: number) => ({
    side,
    time,
    target: {
      position: { x: 0, y: 0, z },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
  });
  return [
    {
      name: "balance-line-walk",
      location: { file: "packages/motions/src/executable/cases/feature/lineWalkFeatures.ts", line: 25, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        {
          id: "line",
          location: { file: "packages/motions/src/executable/cases/feature/lineWalkFeatures.ts", line: 30, column: 11 },
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryQuaternion.identity(),
          },
          points: {},
          fixed: true,
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "walk",
        location: { file: "packages/motions/src/executable/cases/feature/lineWalkFeatures.ts", line: 41, column: 9 },
        ...AutoMovieMotionHumanBalanceWalk.lineWalk({
          type: "footwork",
          on: "line",
          // Authored swing clearance for this synthetic line exercise, metres.
          lift: 0.04,
          phases: [
            { name: "ready", length: 0.5 },
            { name: "first", length: 1 },
            { name: "second", length: 1 },
            { name: "third", length: 1 },
            { name: "settle", length: 0.8 },
          ],
          steps: [
            { ...fall("right", "second", 0.3), event: "footfall1", leave: "first" },
            { ...fall("left", "third", 0.6), event: "footfall2" },
            { ...fall("right", "settle", 0.9), event: "footfall3" },
          ],
        }),
      }),
      promises: [
        {
          type: "order",
          instants: ["footfall1", "footfall2", "footfall3"],
        },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "footfall1",
          to: "footfall3",
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: ["footfall3"] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
  ];
}
