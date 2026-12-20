import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieYawPitch,
} from "@automovie/interface";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

const LOW_SCALE: number = powBinary64(2, -511);

export function aimYawPitch(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  facingDeg: number,
): IAutoMovieYawPitch {
  let dx: number = to.x - from.x;
  let dy: number = to.y - from.y;
  let dz: number = to.z - from.z;
  if (dx === 0 && dy === 0 && dz === 0) return { yawDeg: 0, pitchDeg: 0 };
  // A component difference can overflow only past half the largest double;
  // the endpoints are then read on their common scale.
  const extent: number = Math.max(
    Math.abs(from.x),
    Math.abs(from.y),
    Math.abs(from.z),
    Math.abs(to.x),
    Math.abs(to.y),
    Math.abs(to.z),
  );
  if (extent > Number.MAX_VALUE / 2) {
    dx = to.x / extent - from.x / extent;
    dy = to.y / extent - from.y / extent;
    dz = to.z / extent - from.z / extent;
  }
  const magnitude: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  if (magnitude > Number.MAX_VALUE / 4 || magnitude < LOW_SCALE) {
    dx /= magnitude;
    dy /= magnitude;
    dz /= magnitude;
  }

  const facing: number = ((facingDeg % 360) * Math.PI) / 180;
  const cos: number = Math.cos(facing);
  const sin: number = Math.sin(facing);
  // rotate the world direction by -facing into the actor's local frame
  const localX: number = dx * cos - dz * sin;
  const localZ: number = dx * sin + dz * cos;
  const horizontal: number = Math.hypot(localX, localZ);
  return {
    yawDeg: (Math.atan2(localX, localZ) * 180) / Math.PI,
    pitchDeg: (Math.atan2(dy, horizontal) * 180) / Math.PI,
  };
}
