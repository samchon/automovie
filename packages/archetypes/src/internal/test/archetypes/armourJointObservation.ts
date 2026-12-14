import type { AutoMovieArchetypeArmour } from "../../../weapons/AutoMovieArchetypeArmour";
import {
  AutoMovieCoreGeometry,
  AutoMovieCoreMath,
  AutoMovieCorePhysicalHullFaces,
  AutoMovieCorePlanarArea,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Independent contact observations of the actual transformed armour cells.
 */
export namespace armourJointObservation {
  /**
   * Actual closed hull corners after their current model-space rigid placement.
   */
  export function cells(
    piece: AutoMovieArchetypeArmour.IAssemblyModel,
  ): ReadonlyMap<string, readonly IAutoMovieVector3[]> {
    const output: Map<string, readonly IAutoMovieVector3[]> = new Map();
    for (const shape of piece.shapes()) {
      if (shape.kind !== "hull")
        throw new Error("A joint observation requires actual hull walls");
      output.set(
        shape.id,
        shape.points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieCoreVector3.add(
            shape.transform.position,
            AutoMovieCoreQuaternion.rotateVector(
              shape.transform.rotation,
              point,
            ),
          ),
        ),
      );
    }
    return output;
  }

  /**
   * The least separation of actual opposing parallel hull planes, in metres.
   */
  export function gauge(
    points: readonly IAutoMovieVector3[],
    epsilon: number,
  ): number {
    const faces: IAutoMoviePhysicalHullFaces.IFace[] =
      AutoMovieCorePhysicalHullFaces.build(points).faces;
    let minimum: number = Infinity;
    for (let i: number = 0; i < faces.length; i++)
      for (let j: number = i + 1; j < faces.length; j++) {
        const first: IAutoMoviePhysicalHullFaces.IFace = faces[i]!;
        const second: IAutoMoviePhysicalHullFaces.IFace = faces[j]!;
        const separation: number = first.offset + second.offset;
        if (
          AutoMovieCoreVector3.length(AutoMovieCoreVector3.add(first.normal, second.normal)) <= epsilon &&
          separation > 0
        )
          minimum = Math.min(minimum, separation);
      }
    return minimum;
  }

  /**
   * Shared actual corners and a noncollinear common-face witness area.
   */
  export function shared(
    first: readonly IAutoMovieVector3[],
    second: readonly IAutoMovieVector3[],
    epsilon: number,
  ): { count: number; area: number } {
    const common: IAutoMovieVector3[] = [];
    for (const point of first)
      if (
        second.some(
          (other: IAutoMovieVector3): boolean =>
            distance(point, other) <= epsilon,
        ) &&
        !common.some(
          (other: IAutoMovieVector3): boolean =>
            distance(point, other) <= epsilon,
        )
      )
        common.push(point);
    let area: number = 0;
    for (let i: number = 0; i < common.length; i++)
      for (let j: number = i + 1; j < common.length; j++)
        for (let k: number = j + 1; k < common.length; k++) {
          const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
            AutoMovieCoreVector3.subtract(common[j]!, common[i]!),
            AutoMovieCoreVector3.subtract(common[k]!, common[i]!),
          );
          area = Math.max(area, Math.hypot(cross.x, cross.y, cross.z) / 2);
        }
    return { count: common.length, area };
  }

  /**
   * Positive intersection area of two actual horizontal contact sections.
   */
  export function overlap(
    first: readonly IAutoMovieVector3[],
    second: readonly IAutoMovieVector3[],
    level: number,
    epsilon: number,
  ): number {
    const hull = AutoMovieCoreMath.prepareConvexHull2D();
    const one: [number, number][] = section(first);
    const two: [number, number][] = section(second);
    const intersection: [number, number][] = AutoMovieCoreGeometry.intersectConvexPolygons(
      one,
      two,
    );
    return Math.abs(AutoMovieCorePlanarArea.measureTuples(intersection));

    /** Observed coplanar corners supply the section; no expected course is sampled. */
    function section(points: readonly IAutoMovieVector3[]): [number, number][] {
      return hull(
        points.filter(
          (point: IAutoMovieVector3): boolean =>
            Math.abs(point.y - level) <= epsilon,
        ),
      ).map((point: IAutoMovieVector3): [number, number] => [point.x, point.z]);
    }
  }

  /** The same Euclidean positional comparison owns matching and deduplication. */
  function distance(
    first: IAutoMovieVector3,
    second: IAutoMovieVector3,
  ): number {
    return Math.hypot(
      first.x - second.x,
      first.y - second.y,
      first.z - second.z,
    );
  }
}
