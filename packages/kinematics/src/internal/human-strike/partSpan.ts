import { AutoMovieGeometryPhysics as Physics, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

const AT_ORIGIN: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

/** The width of the solids on a bone along a unit direction of its frame, metres, null without solids. */
export function partSpan(rig: IRig | undefined, bone: AutoMovieHumanoidBone, direction: Vector): number | null {
  const shapes = (rig?.geometry ?? rig?.segments ?? rig?.profile)?.segments.find((row) => row.bone === bone)?.shapes;
  if (!shapes?.length) return null;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const shape of shapes) {
    const span = Physics.preparePhysicalShapeSpan(shape)(AT_ORIGIN, direction);
    low = Math.min(low, span[0]);
    high = Math.max(high, span[1]);
  }
  return high - low;
}
