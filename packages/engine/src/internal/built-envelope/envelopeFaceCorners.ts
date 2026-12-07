import type {
  IAutoMovieBuiltEnvelopeCorner,
  IAutoMovieBuiltEnvelopeFace,
  IAutoMovieVector3,
} from "@automovie/interface";
import { OBSERVATION_EPSILON } from "../built-space-observation/OBSERVATION_EPSILON";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

export function envelopeFaceCorners(
  faces: readonly IAutoMovieBuiltEnvelopeFace[],
): IAutoMovieBuiltEnvelopeCorner[] {
  const facades: IAutoMovieBuiltEnvelopeFace[] = faces.filter(
    (face: IAutoMovieBuiltEnvelopeFace): boolean => face.aspect === "facade",
  );
  const corners: IAutoMovieBuiltEnvelopeCorner[] = [];
  for (let i: number = 0; i < facades.length; i++)
    for (let j: number = i + 1; j < facades.length; j++) {
      const ordered: boolean =
        compareCodeUnits(facades[i]!.boundary, facades[j]!.boundary) <=
        0;
      const a: IAutoMovieBuiltEnvelopeFace = ordered
        ? facades[i]!
        : facades[j]!;
      const b: IAutoMovieBuiltEnvelopeFace = ordered
        ? facades[j]!
        : facades[i]!;
      if (a.building !== b.building) continue;
      if (
        length(cross(a.normal, b.normal)) <=
        OBSERVATION_EPSILON
      )
        continue;
      const tolerance: number =
        Math.max(a.thickness, b.thickness) + OBSERVATION_EPSILON;
      // Average approximately nearest vertex-pair midpoints as the corner proxy.
      // Proximity alone does not establish a shared geometric edge.
      let best: number = Number.POSITIVE_INFINITY;
      const meetings: IAutoMovieVector3[] = [];
      for (const left of a.vertices)
        for (const right of b.vertices) {
          const gap: number = length(
            subtract(left, right),
          );
          if (gap > Math.min(tolerance, best + OBSERVATION_EPSILON))
            continue;
          if (gap < best - OBSERVATION_EPSILON) {
            best = gap;
            meetings.length = 0;
          }
          meetings.push(
            scale(
              add(left, right),
              0.5,
            ),
          );
        }
      if (meetings.length === 0) continue;
      const meeting: IAutoMovieVector3 = scale(
        meetings.reduce(
          (
            sum: IAutoMovieVector3,
            point: IAutoMovieVector3,
          ): IAutoMovieVector3 => add(sum, point),
          { x: 0, y: 0, z: 0 },
        ),
        1 / meetings.length,
      );
      const toB: IAutoMovieVector3 = subtract(
        b.centroid,
        meeting,
      );
      if (length(toB) <= OBSERVATION_EPSILON) continue;
      const turn: number = dot(
        a.normal,
        normalize(toB),
      );
      if (Math.abs(turn) <= OBSERVATION_EPSILON) continue;
      corners.push({
        id: `${a.boundary}+${b.boundary}`,
        building: a.building,
        facades: [a.boundary, b.boundary],
        kind: turn < 0 ? "exterior" : "reentrant",
        position: meeting,
        normal: normalize(
          add(a.normal, b.normal),
        ),
      });
    }
  return corners.sort(
    (
      left: IAutoMovieBuiltEnvelopeCorner,
      right: IAutoMovieBuiltEnvelopeCorner,
    ): number => compareCodeUnits(left.id, right.id),
  );
}
