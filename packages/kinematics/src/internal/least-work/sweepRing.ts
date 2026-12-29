import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ISweptRing } from "./ISweptRing";

/**
 * Sweep both endpoint links of a rig loop once with derivatives so planar and spherical
 * closed-form ring preparers share the same world-space frames and link twists.
 */
export function sweepRing(
  rig: IAutoMovieResolvedRig,
  { a, b }: Pick<IAutoMovieResolvedRig.ILoop, "a" | "b">,
  ways: readonly [a: readonly number[], b: readonly number[]],
  values: Float64Array,
): ISweptRing | null {
  const { scale } = AutoMovieGeometryVector3;
  const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const links: Int32Array = Int32Array.of(a.link, b.link);
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    pose: {
      body: 0,
      root: {
        position: nothing,
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      values,
      velocity: null,
      rates: null,
    },
    want: { links, derivatives: links },
  });
  if (!swept.success) return null;
  const { frames, derivatives } = swept.value;
  const frameOf = (
    { link, transform }: IAutoMovieResolvedRig.IFixed,
  ): { readonly link: IAutoMovieVector3; readonly at: IAutoMovieRigidTransform } => {
    const off: number = 7 * link;
    const place: IAutoMovieRigidTransform = {
      position: { x: frames[off]!, y: frames[off + 1]!, z: frames[off + 2]! },
      rotation: { x: frames[off + 3]!, y: frames[off + 4]!, z: frames[off + 5]!, w: frames[off + 6]! },
    };
    return {
      link: place.position,
      at: AutoMovieGeometryRigidTransform.prepareCompose(place)(transform),
    };
  };
  const first = frameOf(a);
  const second = frameOf(b);
  const columns: number = 6 + rig.coordinates.length;
  const radPerDeg: number = AutoMovieGeometryMath.radians(1);
  // How one coordinate moves a link: per unit, metres and radians.
  const moves = (
    side: 0 | 1,
    coordinate: number,
  ): ISweptRing.IJoint => {
    const table: Float64Array = derivatives![side]!;
    const read = (row: number): number => table[row * columns + 6 + coordinate]!;
    return {
      coordinate,
      shift: { x: read(0), y: read(1), z: read(2) },
      turn: scale({ x: read(3), y: read(4), z: read(5) }, radPerDeg),
    };
  };
  return {
    first,
    second,
    side0: ways[0].map((coordinate: number): ISweptRing.IJoint => moves(0, coordinate)),
    side1: ways[1].map((coordinate: number): ISweptRing.IJoint => moves(1, coordinate)),
  };
}
