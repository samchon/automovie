import type { IPath as ISteerAutoMovieCrowdGeometryPath } from "./IPath";
import type { IFollowResult as ISteerAutoMovieCrowdGeometryFollowResult } from "./IFollowResult";
import type { IPathSegment as ISteerAutoMovieCrowdGeometryPathSegment } from "./IPathSegment";

/**
 * A reader of the desired heading and speed at a position: toward the point `lookahead`
 * seconds of desired travel past the nearest point of the path, the speed
 * falling linearly within `arrival` relaxation times of travel from the
 * destination (Reynolds 1999's path following and arrival).
 */
export function prepareFollow(
  path: ISteerAutoMovieCrowdGeometryPath,
  speed: number,
  tau: number,
  lookahead: number,
  arrival: number,
): (px: number, pz: number) => ISteerAutoMovieCrowdGeometryFollowResult {
  const { segments, stretches, locate, length: total }: ISteerAutoMovieCrowdGeometryPath = path;
  const ahead: number = speed * lookahead;
  const slowing: number = speed * tau * arrival;
  return (px: number, pz: number): ISteerAutoMovieCrowdGeometryFollowResult => {
    // The nearest point of the polyline, the earliest stretch on a tie.
    let best: number = Infinity;
    let along: number = 0;
    let offset: number = 0;
    for (const { x, z, dx, dz, start, length } of stretches) {
      const u: number = Math.max(
        0,
        Math.min(length, (px - x) * dx + (pz - z) * dz),
      );
      const d: number = Math.hypot(x + dx * u - px, z + dz * u - pz);
      if (d < best - 1e-12) {
        best = d;
        along = start + u;
        offset = d;
      }
    }
    const remaining: number = total - along + offset;
    const s: number = Math.min(total, along + ahead);
    const segment: ISteerAutoMovieCrowdGeometryPathSegment = segments[locate(s)]!;
    const span: number = segment.length;
    const w: number =
      span < 1e-12 ? 1 : Math.min(1, Math.max(0, (s - segment.start) / span));
    const tx: number = segment.x + segment.deltaX * w - px;
    const tz: number = segment.z + segment.deltaZ * w - pz;
    const length: number = Math.hypot(tx, tz);
    if (length < 1e-9 || remaining < 1e-9) return { x: 0, z: 0, speed: 0 };
    return {
      x: tx / length,
      z: tz / length,
      speed: speed * Math.min(1, remaining / slowing),
    };
  };
}
