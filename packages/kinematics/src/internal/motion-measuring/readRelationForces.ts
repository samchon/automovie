import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMovedBody } from "./IMovedBody";
import type { IRelationForce } from "./IRelationForce";
import { anchorFrame } from "./anchorFrame";
import { composePlaces } from "./composePlaces";
import { frameParts } from "./frameParts";
import { holdsAt } from "./holdsAt";
import { nameStatement } from "./nameStatement";

/**
 * Read the forces of every relation that joins one body at a second.
 *
 * @param read Gives the links of a body at that second and side.
 * @returns What is missing where a frame of such a relation is carried by no single link.
 */
export function readRelationForces(
  { motion }: IMeasureContext,
  read: (body: number) => IMovedBody,
  second: number,
  side: AutoMovieCompilerSide,
  body: number,
): readonly IRelationForce[] | string {
  const vectorAt = (curve: number): IAutoMovieVector3 => {
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      motion.curves[curve]!,
      second,
      side,
      values,
    );
    return { x: values[0]!, y: values[1]!, z: values[2]! };
  };
  const placeOf = (
    { body: owner, link, transform }: IAutoMovieResolvedFrameFixed,
  ): IAutoMovieRigidTransform =>
    owner < 0 ? transform : composePlaces(read(owner).links[link]!, transform);
  const found: IRelationForce[] = [];
  for (const relation of motion.relations) {
    if (!holdsAt(relation.interval, second, side)) continue;
    const joined: boolean = [relation.a, relation.b].flatMap(frameParts).some(
      (part) => part.type !== "derived" && part.body === body,
    );
    if (!joined) continue;
    const [a, b]: readonly (IAutoMovieResolvedFrameFixed | null)[] = [
      anchorFrame(relation.a),
      anchorFrame(relation.b),
    ];
    if (!a || !b)
      return `the link that carries a frame of relation ${nameStatement(relation.statement)}`;
    const { rotation } = placeOf(a);
    const turned = (curve: number): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      vectorAt(curve),
    );
    found.push({
      relation,
      a,
      b,
      point: relation.point < 0 ? placeOf(b).position : vectorAt(relation.point),
      passed: relation.force < 0
        ? null
        : {
            force: turned(relation.force),
            moment: relation.moment < 0
              ? { x: 0, y: 0, z: 0 }
              : turned(relation.moment),
          },
    });
  }
  return found;
}
