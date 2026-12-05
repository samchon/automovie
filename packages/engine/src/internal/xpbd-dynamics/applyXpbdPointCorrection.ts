import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { applyXpbdPositionPair } from "./applyXpbdPositionPair";
import { solveXpbdCombinedMassMatrix } from "./solveXpbdCombinedMassMatrix";

/** Close a point-attachment gap as one linearized block. */
export function applyXpbdPointCorrection(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  d: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  const p: IAutoMovieVector3 | null = solveXpbdCombinedMassMatrix(
    pointMatrix(first, armA),
    pointMatrix(second, armB),
    d,
  );
  if (p !== null) applyXpbdPositionPair(first, second, p, armA, armB);
}

function pointMatrix(
  body: AutoMovieEngineXpbdBody | null,
  arm: IAutoMovieVector3,
): number[] {
  if (body === null || !body.dynamic) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const inverseMass: number = body.inverseMass();
  const result: number[] = [];
  for (const e of [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ]) {
    const column: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(e, inverseMass),
      AutoMovieEngineVector3.cross(
        body.frozenInverseInertia(AutoMovieEngineVector3.cross(arm, e)),
        arm,
      ),
    );
    result.push(column.x, column.y, column.z);
  }
  // Columns were pushed; transpose to row-major.
  return [
    result[0]!,
    result[3]!,
    result[6]!,
    result[1]!,
    result[4]!,
    result[7]!,
    result[2]!,
    result[5]!,
    result[8]!,
  ];
}
