import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the segment parameter minimizing the greatest face-plane distance.
 *
 * Returns `null` when the segment stays outside the solid.
 */
export function prepareDeepestHullSegment(
  faces: readonly Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">[],
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number | null {
  const count: number = faces.length;
  let planes: Float64Array | undefined;
  let sharedLevel: Float64Array | undefined;
  let sharedSlope: Float64Array | undefined;
  let sharedBusy: boolean = false;
  return (a: IAutoMovieVector3, b: IAutoMovieVector3): number | null => {
    if (count === 0) return 0;
    if (planes === undefined) {
      const packed: Float64Array = new Float64Array(count * 4);
      for (let f: number = 0, o: number = 0; f < count; ++f, o += 4) {
        const face = faces[f]!;
        packed[o] = face.normal.x;
        packed[o + 1] = face.normal.y;
        packed[o + 2] = face.normal.z;
        packed[o + 3] = face.offset;
      }
      sharedLevel ??= new Float64Array(count);
      sharedSlope ??= new Float64Array(count);
      planes ??= packed;
    }
    const ownShared: boolean = !sharedBusy;
    if (ownShared) sharedBusy = true;
    const level: Float64Array = ownShared
      ? sharedLevel!
      : new Float64Array(count);
    const slope: Float64Array = ownShared
      ? sharedSlope!
      : new Float64Array(count);
    try {
      const ax: number = a.x;
      const ay: number = a.y;
      const az: number = a.z;
      const ex: number = b.x - ax;
      const ey: number = b.y - ay;
      const ez: number = b.z - az;
      for (let f: number = 0, o: number = 0; f < count; ++f, o += 4) {
        const nx: number = planes[o]!;
        const ny: number = planes[o + 1]!;
        const nz: number = planes[o + 2]!;
        level[f] = nx * ax + ny * ay + nz * az - planes[o + 3]!;
        slope[f] = nx * ex + ny * ey + nz * ez;
      }
      // The plane greatest just after the start: the steepest among equals.
      let current: number = 0;
      for (let f: number = 0; f < count; ++f) {
        const l: number = level[f]!;
        const curLevel: number = level[current]!;
        if (l > curLevel || (l === curLevel && slope[f]! > slope[current]!))
          current = f;
      }
      let t: number = 0;
      while (slope[current]! < 0) {
        let meet: number = 1;
        let after: number = -1;
        const curLevel: number = level[current]!;
        const curSlope: number = slope[current]!;
        for (let f: number = 0; f < count; ++f) {
          const sf: number = slope[f]!;
          if (sf <= curSlope) continue;
          const s: number = (curLevel - level[f]!) / (sf - curSlope);
          if (s < meet || (s === meet && after >= 0 && sf > slope[after]!)) {
            meet = s;
            after = f;
          }
        }
        if (after < 0) {
          t = 1;
          break;
        }
        t = Math.max(t, meet);
        current = after;
      }
      return level[current]! + slope[current]! * t > 0 ? null : t;
    } finally {
      if (ownShared) sharedBusy = false;
    }
  };
}
