import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

export function pointXpbdPointCorrectionMatrix(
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
    const column: IAutoMovieVector3 = addVector3(
      scaleVector3(e, inverseMass),
      crossVector3(
        body.frozenInverseInertia(crossVector3(arm, e)),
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
