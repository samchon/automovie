import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import * as QuadrupedBarrel from "../../quadruped-anatomy/QuadrupedBarrel";

import type { Parent } from "./Parent";
import type { IParent } from "./IParent";
import type { IAttachment } from "./IAttachment";
import { axisPoint } from "./axisPoint";
import { roundoff } from "./roundoff";

/**
 * Admit physical connections and snapshot their fixed parent-local points.
 */
export function read(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parents: Readonly<Record<Parent, IParent>>,
): Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IAttachment>> {
  return {
    leftFore: binding("trunk", limbs.leftFore[0]!, parents.trunk),
    rightFore: binding("trunk", limbs.rightFore[0]!, parents.trunk),
    leftHind: binding(
      "hindquarters",
      limbs.leftHind[0]!,
      parents.hindquarters,
    ),
    rightHind: binding(
      "hindquarters",
      limbs.rightHind[0]!,
      parents.hindquarters,
    ),
  };
}

/*
 * Read-only physical membership and primitive-centre inverse rigid
 * conversion.
 */
function binding(
  parent: Parent,
  point: IAutoMovieVector3 | undefined,
  solid: IParent,
): IAttachment {
  if (point === undefined)
    throw new RangeError(`Missing actual ${parent} limb attachment`);
  const nearest: IAutoMovieVector3 = axisPoint(point, solid);
  const scaled: number = QuadrupedBarrel.norm(
    solid.section,
    {
      x: point.x - nearest.x,
      y: point.y - nearest.y,
      z: point.z - nearest.z,
    },
    QuadrupedBarrel.lateral(solid),
  );
  if (
    solid.section.halfWidth <= 0 ||
    solid.section.halfDepth <= 0 ||
    scaled >
      1 +
        roundoff(point, nearest, solid.section.halfDepth) /
          solid.section.halfWidth
  )
    throw new RangeError(
      `The actual ${parent} does not contain its limb attachment: scaled distance ${scaled}, half-width ${solid.section.halfWidth} m, half-depth ${solid.section.halfDepth} m`,
    );
  const parentLocal: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(solid.frame.rotation),
      {
        x: point.x - solid.frame.translation.x,
        y: point.y - solid.frame.translation.y,
        z: point.z - solid.frame.translation.z,
      },
    );
  return { parent, point: { ...point }, parentLocal };
}
