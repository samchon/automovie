import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import {
  preparePhysicalGeometryContact,
} from "../physical-geometry/preparePhysicalGeometryContact";
import {
  preparePhysicalGeometryShape,
} from "../physical-geometry/preparePhysicalGeometryShape";
import {
  preparePhysicalShapeContactFeatureAtBand,
} from "../physical-shape-manifold/preparePhysicalShapeContactFeatureAtBand";
import {
  preparePhysicalShapeSupport,
} from "../physical-shape-reads/preparePhysicalShapeSupport";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import type {
  ILinearizePhysicalSeparationSide,
} from "./ILinearizePhysicalSeparationSide";
import { prepareSide } from "./prepareSide";
import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { scale as scaleVector3 } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareLinearizePhysicalSeparation(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  a: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
  b: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  measured?: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]>,
) => (
  first: IAutoMovieRigidTransform,
  second: IAutoMovieRigidTransform,
) => number {
  const supportA: ReturnType<typeof preparePhysicalShapeSupport> =
    preparePhysicalShapeSupport(a.shape);
  const supportB: ReturnType<typeof preparePhysicalShapeSupport> =
    preparePhysicalShapeSupport(b.shape);
  const side = prepareSide(
    preparePhysicalShapeContactFeatureAtBand(a.shape),
    preparePhysicalShapeContactFeatureAtBand(b.shape),
  );
  const readContact = preparePhysicalGeometryContact(
    geometry,
    preparePhysicalGeometryShape(geometry, a),
    preparePhysicalGeometryShape(geometry, b),
  );
  return (
    acceptedA: IAutoMovieRigidTransform,
    acceptedB: IAutoMovieRigidTransform,
    measured?: ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]>,
  ) => {
  /*
   * Freeze the current separating normal and the bone-local witnesses of the
   * contact patch for a Jacobian probe. Each patch point's separation moves by n
   * dot (Jb-Ja), as derived in Drake's CalcDistanceDerivatives (bdcd5ff,
   * distance_constraint_utilities.cc); the row is the least of them, the
   * separation of the patch point that presses deepest. Two faces touching along
   * a patch (Ericson, "Real-Time Collision Detection", 2005, sec. 5.5; Gregorius,
   * "Robust Contact Creation for Physics Simulations", GDC 2015) deepen at the
   * patch corner a relative turn drives in, which one witness cannot see; a
   * vertex or crossing-edge contact has one point and keeps its exact derivative.
   * The patch is `physicalShapeContactManifold`'s, counting features tied up to
   * the roundoff of the poses: the square root of the double-precision epsilon
   * times the metre scale of the pair's positions. Without a patch point, the
   * measured witnesses are the one point. When pushing the pair apart the other
   * way along the same axis needs the same depth (two bars crossing at equal
   * centres), the signed distance has a kink there: the other side is modelled
   * the same way and the row is the greater of the two, the signed distance's own
   * first-order form, a maximum over separating directions. The row is piecewise
   * linear in the poses where a patch has several points or both sides tie; the
   * articulated solver reads its slope on each side (solvePhysicalTargetForest).
   * Native signed distance remains the nonlinear merit; this model neither moves
   * a body nor reports clearance or an impulse. Inactive pairs have a zero row. A
   * supplied measurement must belong to these exact colliders and poses; null
   * retains the already measured inactive pair without querying it again.
   */
    const receipt: ReturnType<
    IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
  > =
    measured === undefined ? readContact(acceptedA, acceptedB, 0) : measured;
    if (!receipt || receipt.separation >= 0) return (): number => 0;
    const scale: number = Math.max(
      1,
      length(acceptedA.position),
      length(acceptedB.position),
    );
    const band: number = Math.sqrt(Number.EPSILON) * scale;
    const sides: AutoMovieEnginePhysics.IPhysicalSeparationSide[] = [
      side(acceptedA, acceptedB, receipt.normal, band, receipt.separation, [
        {
          pointA: subtract(
            receipt.point,
            scaleVector3(
              receipt.normal,
              receipt.separation / 2,
            ),
          ),
          pointB: add(
            receipt.point,
            scaleVector3(
              receipt.normal,
              receipt.separation / 2,
            ),
          ),
        },
      ]),
    ];
  // Pushed out the other way along the same axis, the pair may need the
  // same depth: the signed distance then has a kink, and both sides model it.
    const opposite: IAutoMovieVector3 = scaleVector3(
      receipt.normal,
      -1,
    );
    const gap: number =
    dot(
      opposite,
      supportB(acceptedB, receipt.normal),
    ) - dot(opposite, supportA(acceptedA, opposite));
    if (Math.abs(gap - receipt.separation) <= band) {
      const other: AutoMovieEnginePhysics.IPhysicalSeparationSide = side(
        acceptedA,
        acceptedB,
        opposite,
        band,
        gap,
        [],
      );
      if (other.witnesses.length) sides.push(other);
    }
    const models: readonly ILinearizePhysicalSeparationSide[] = sides.map(
      (entry): ILinearizePhysicalSeparationSide => ({
        separation: entry.separation,
        normal: entry.normal,
        witnesses: entry.witnesses.map((witness) => ({
          pointA: preparePhysicalSupportPoint(witness.localA),
          pointB: preparePhysicalSupportPoint(witness.localB),
          difference: witness.difference,
        })),
      }),
    );
    return (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
  ): number =>
    Math.max(
      ...models.map(
        (entry): number =>
          entry.separation +
          Math.min(
            ...entry.witnesses.map(
              ({ pointA, pointB, difference }): number =>
                dot(
                  entry.normal,
                  subtract(
                    subtract(
                      pointB(poseB),
                      pointA(poseA),
                    ),
                    difference,
                  ),
                ),
            ),
          ),
      ),
    );
  };
}
