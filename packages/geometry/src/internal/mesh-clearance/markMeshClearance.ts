import type {
  IAutoMovieMark,
  IAutoMovieMarkMeshClearance,
  IAutoMovieMeshClearanceWitness,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { depthAxes } from "./depthAxes";

export function markMeshClearance(
  props: IAutoMovieMarkMeshClearance.IProps,
): IAutoMovieMark[] {
  if (props.front.positions.length % 3 !== 0)
    throw new Error(
      "markAutoMovieMeshClearance: front positions must hold XYZ triples",
    );
  const vertices: number = props.front.positions.length / 3;
  const { x, y, z } = depthAxes(props.axis)[2];
  return Array.from(
    props.witnesses,
    (
      witness: IAutoMovieMeshClearanceWitness,
      ordinal: number,
    ): IAutoMovieMark => {
      if (witness.vertices.length !== 3 || witness.weights.length !== 3)
        throw new Error(
          `markAutoMovieMeshClearance: witness ${ordinal} does not hold three vertices and three weights`,
        );
      const front: number[] = [0, 0, 0];
      for (let k: number = 0; k < 3; ++k) {
        const vertex: number = witness.vertices[k]!;
        const weight: number = witness.weights[k]!;
        if (vertex < 0 || vertex >= vertices)
          throw new Error(
            `markAutoMovieMeshClearance: witness ${ordinal} names vertex ${vertex}, outside the ${vertices} vertices of the front mesh`,
          );
        for (let c: number = 0; c < 3; c++) {
          front[c]! += weight * props.front.positions[vertex * 3 + c]!;
        }
      }
      const back: number[] = [x, y, z].map(
        (share: number, c: number): number => front[c]! - share * witness.gap,
      );
      const points: number[] = [...front, ...back];
      // Detects overflow of this code's own endpoint arithmetic, not an
      // invalid input.
      if (points.some(overflowsBinary64))
        throw new Error(
          `markAutoMovieMeshClearance: witness ${ordinal} has overflowed endpoints`,
        );
      return {
        path: `${props.path}/clearance/${ordinal}`,
        kind: "clearance",
        label: "clearance witness",
        color: 0x9acd32,
        shape: { type: "segments", points },
        flagged: witness.gap < 0,
        anchor: props.anchor,
      };
    },
  );
}
