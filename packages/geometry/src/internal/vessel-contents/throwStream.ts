import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";

/** Places that draw a stream. Between two of them a curve that falls bends by less than an eye sees. */
const PLACES: number = 17;

/** Least speed for which a stream is drawn, metres per second. Slower it would be endlessly wide. */
const SLOW: number = 0.1;

/**
 * Follow a stream as a thrown body until it has fallen as far as it is stated.
 *
 * The same amount passes each place, so the stream is as thin as it is fast there.
 */
export function throwStream({
  from,
  velocity,
  gravity,
  flow,
  falls,
}: AutoMovieGeometryVesselContents.IStream): readonly AutoMovieGeometryVesselContents.IStreamPlace[] {
  const pull: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  if (!(flow > 0) || !(falls > 0) || pull === 0) return [];
  const down: number =
    (velocity.x * gravity.x + velocity.y * gravity.y + velocity.z * gravity.z) /
    pull;
  const lasts: number = (Math.sqrt(down * down + 2 * pull * falls) - down) / pull;
  return Array.from({ length: PLACES }, (_, index) => {
    const second: number = (lasts * index) / (PLACES - 1);
    const [place, speed]: readonly IAutoMovieVector3[] = [
      [1, second, (second * second) / 2],
      [0, 1, second],
    ].map(([at, way, fall]) => ({
      x: at! * from.x + way! * velocity.x + fall! * gravity.x,
      y: at! * from.y + way! * velocity.y + fall! * gravity.y,
      z: at! * from.z + way! * velocity.z + fall! * gravity.z,
    }));
    const fast: number = Math.max(
      SLOW,
      Math.sqrt(speed!.x ** 2 + speed!.y ** 2 + speed!.z ** 2),
    );
    return { place: place!, radius: Math.sqrt(flow / (Math.PI * fast)) };
  });
}
