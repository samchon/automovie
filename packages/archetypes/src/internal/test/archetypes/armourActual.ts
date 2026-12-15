import type { AutoMovieArchetypeArmour } from "../../../weapons/AutoMovieArchetypeArmour";
import {
  AutoMovieCorePhysicalHullFaces,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieBodyMeasure,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Independent observations of actual armour meshes and their actual colliders.
 */
export namespace armourActual {
  /**
   * Read transformed positions from actual selected emitted meshes.
   */
  export function points(
    piece: AutoMovieArchetypeArmour.IAssemblyModel,
    prefix?: string,
  ): IAutoMovieVector3[] {
    const output: IAutoMovieVector3[] = [];
    for (const part of piece.parts) {
      if (prefix !== undefined && !part.id.startsWith(prefix)) continue;
      if (part.geometry.type !== "mesh" || part.transform === null)
        throw new Error(
          `Armour ${part.id} has no actual transformed wall mesh`,
        );
      const positions: number[] = part.geometry.mesh.positions;
      for (let index: number = 0; index < positions.length; index += 3) {
        const local: IAutoMovieVector3 = {
          x: positions[index]! * part.transform.scale.x,
          y: positions[index + 1]! * part.transform.scale.y,
          z: positions[index + 2]! * part.transform.scale.z,
        };
        output.push(
          AutoMovieCoreVector3.add(
            part.transform.translation,
            AutoMovieCoreQuaternion.rotateVector(
              part.transform.rotation,
              local,
            ),
          ),
        );
      }
    }
    if (output.length === 0)
      throw new Error(`Armour selection ${prefix} has no actual points`);
    return output;
  }

  /**
   * Exact coordinate extrema of the actual selected emitted vertices.
   */
  export function bounds(
    piece: AutoMovieArchetypeArmour.IAssemblyModel,
    prefix?: string,
  ): { low: IAutoMovieVector3; high: IAutoMovieVector3 } {
    const vertices: IAutoMovieVector3[] = points(piece, prefix);
    const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const high: IAutoMovieVector3 = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const point of vertices)
      for (const axis of ["x", "y", "z"] as const) {
        low[axis] = Math.min(low[axis], point[axis]);
        high[axis] = Math.max(high[axis], point[axis]);
      }
    return { low, high };
  }

  /**
   * Observe the existing nominal plate clearance at its physical fitting site.
   */
  export function plate(
    kind: AutoMovieArchetypeArmour.Kind,
    piece: AutoMovieArchetypeArmour.IAssemblyModel,
    measure: IAutoMovieBodyMeasure,
  ): number {
    if (kind === "mail") return 0;
    if (kind === "cuirass") {
      const section: ReturnType<typeof bounds> = bounds(piece, "side-1");
      return section.high.x - section.low.x;
    }
    const helmet: boolean = kind.endsWith("Helmet");
    const prefix: string = helmet
      ? "bowl"
      : kind === "gauntlet"
        ? "cuff"
        : "guard";
    const radius: number = helmet
      ? measure.headRadius + 0.75 * 0.0254
      : kind === "greave"
        ? measure.shankRadius
        : measure.forearmRadius;
    const gauges: number[] = [];
    for (const shape of piece.shapes()) {
      if (!shape.id.startsWith(prefix) || shape.kind !== "hull") continue;
      const faces: IAutoMoviePhysicalHullFaces.IFace[] = AutoMovieCorePhysicalHullFaces.build(
        shape.points,
      ).faces.filter(
        (face: IAutoMoviePhysicalHullFaces.IFace): boolean =>
          helmet || Math.abs(face.normal.y) < 1e-12,
      );
      const inside: number = Math.min(
        ...faces.map(
          (face: IAutoMoviePhysicalHullFaces.IFace): number => face.offset,
        ),
      );
      if (Math.abs(inside + radius) > 1e-12)
        throw new Error(
          `${shape.id} does not preserve its independently measured body/padding boundary`,
        );
      gauges.push(
        Math.max(
          ...faces.map(
            (face: IAutoMoviePhysicalHullFaces.IFace): number => face.offset,
          ),
        ) + inside,
      );
    }
    if (gauges.length === 0)
      throw new Error("Armour has no measured radial wall cells");
    return Math.min(...gauges);
  }

  /**
   * Signed distance to the actual declared closed wall-cell colliders.
   */
  export function distance(
    piece: AutoMovieArchetypeArmour.IAssemblyModel,
    point: IAutoMovieVector3,
    prefix?: string,
  ): number {
    const pose: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const shapes: IAutoMoviePhysicalShape[] = piece
      .shapes()
      .filter(
        (shape: IAutoMoviePhysicalShape): boolean =>
          prefix === undefined || shape.id.startsWith(prefix),
      );
    if (shapes.length === 0)
      throw new Error("Armour has no actual wall colliders");
    return Math.min(
      ...shapes.map(
        (shape: IAutoMoviePhysicalShape): number =>
          AutoMovieCorePhysics.preparePhysicalShapeNearest(shape)(
            pose,
            point,
            point,
          ).distance,
      ),
    );
  }
}
