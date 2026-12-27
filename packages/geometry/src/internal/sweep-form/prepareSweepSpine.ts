import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSweepSpine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { cross } from "../vectors/vector3";
import type { ISweepSpine } from "./ISweepSpine";
import { chordShares } from "./chordShares";
import { loadSweepSpine } from "./loadSweepSpine";
import { mitreRings } from "./mitreRings";
import { readKnotShare } from "./readKnotShare";

/** Read a sweep's path as a curve through its points or as straight lengths between them. */
export function prepareSweepSpine(
  spine: IAutoMovieSweepSpine,
): IAutoMovieResult<ISweepSpine, IAutoMovieGeometryError, null> {
  if (spine.corners !== "mitred") {
    const loaded = loadSweepSpine(spine, true);
    if (!loaded.success) return loaded;
    const { length, frame } = loaded.value;
    return {
      ...loaded,
      value: {
        length: length(),
        // Points that fall together share one place.
        points: chordShares(spine.points).filter((at, k, all) => k === 0 || at > all[k - 1]!),
        round: true,
        frame,
        next: () => null,
      },
    };
  }
  const first = mitreRings(spine.points, [])[0];
  if (first === undefined)
    return refuseGeometry("surface", "sweep spine points all coincide", {
      path: "$input.spine.points",
      value: spine.points,
    });
  const warnings: IAutoMovieGeometryError[] = [];
  // The second axis stands across the path and the stated first one.
  const rings = mitreRings(spine.points, [], cross(first.frame.normal, spine.normal), (
    at,
  ) => warnings.push({
    ...missGeometry("surface", `sweep spine doubles back at point ${at}, where its section stands square`, {
      path: `$input.spine.points[${at}]`,
      value: spine.points[at],
    }),
    severity: "warning",
  }));
  const length: number = rings.at(-1)!.along;
  const points: number[] = rings.map(({ along }, k) =>
    k + 1 === rings.length ? 1 : along / length,
  );
  return { success: true, ...(warnings.length && { warnings }), value: {
    length,
    points,
    round: false,
    frame: (u, out, at): void => {
      const [k, share] = readKnotShare(points, u);
      // The frame of a ring belongs to the length that ends there.
      const { frame: { x, y, normal } } = rings[share === 0 ? k : k + 1]!;
      const from: IAutoMovieVector3 = rings[k]!.frame.origin;
      const to: IAutoMovieVector3 = rings[Math.min(k + 1, rings.length - 1)]!.frame.origin;
      out.set([
        from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share, from.z + (to.z - from.z) * share,
        x.x, x.y, x.z, y.x, y.y, y.z, normal.x, normal.y, normal.z,
      ], at);
    },
    next: (u): IAutoMovieVector3 | null => {
      const k: number = points.indexOf(u);
      return k > 0 ? (rings[k + 1]?.frame.normal ?? null) : null;
    },
  } };
}
