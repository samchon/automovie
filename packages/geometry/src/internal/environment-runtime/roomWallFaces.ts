import type {
  AutoMovieModelMaterial,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IRoomFace } from "./IRoomFace";
import type { IWallEnd } from "./IWallEnd";
import { cutFace } from "./cutFace";
import { faceRectangle } from "./faceRectangle";

/**
 * Lay the inner faces of the walls along one side of a room, in the building's frame.
 *
 * A side runs between two corners of the room's outline, the room on its left. At a
 * corner its faces end where the inner faces of both walls meet, and between two runs
 * on the wall's centre line. The face of a wall that leans turns about its foot.
 *
 * @param side The two corners on the centre line.
 * @param inner The same corners on the inner face, at the height of the floor.
 */
export function roomWallFaces(
  side: readonly [IAutoMovieVector3, IAutoMovieVector3], inner: readonly [IAutoMovieVector3, IAutoMovieVector3],
  runs: readonly IRun[],
): IRoomFace[] {
  const [p, q] = side;
  const length: number = hypotBinary64(q.x - p.x, q.z - p.z);
  const x: number = (q.x - p.x) / length;
  const z: number = (q.z - p.z) / length;
  const along = (point: Pick<IAutoMovieVector3, "x" | "z">): number => (point.x -
    p.x) * x +
    (point.z -
    p.z) * z;
  const start: number = along(inner[0]);
  const corner = (point: IRun["a"]): number =>
    along(
      point.x === p.x && point.z === p.z
        ? inner[0]
        : point.x === q.x && point.z === q.z
          ? inner[1]
          : point,
    );
  return runs.flatMap((run): IRoomFace[] => {
    const ends: readonly [number, number] = [corner(run.a), corner(run.b)];
    const low: number = Math.min(...ends);
    const high: number = Math.max(...ends);
    if (low >= high) return [];
    const from: number = along(run.a);
    const way: number = Math.sign(along(run.b) - from);
    const eps: number = weldDistance(run.length);
    // The wall's own +Z looks away from the room that lies on its left.
    const lean: number = -way * run.lean * Math.PI / 180;
    const up: number = cosBinary64(lean);
    const inward: number = sinBinary64(lean);
    const lay = (
      ring: readonly IAutoMovieVector2[],
      whole: boolean,
    ): IAutoMovieVector3[] => {
      // The room sees the face from the side from which the ring runs the other way.
      const row = way > 0
        ? ring.map((_, i) => ring[(ring.length + 1 - i) % ring.length]!)
        : ring;
      return row.map(({ x: u, y: v }) => {
        const s: number = whole && u <= eps
          ? ends[0] + way * run.ends[0].y * v
          : whole && u >= run.length - eps
            ? ends[1] + way * run.ends[1].y * v
            : Math.max(low, Math.min(high, from + way * u));
        return {
          x: inner[0].x + x * (s - start) + z * inward * v,
          y: inner[0].y + up * v,
          z: inner[0].z + z * (s - start) - x * inward * v,
        };
      });
    };
    return [
      {
        id: run.id,
        kind: "wall",
        outline: lay(run.outline, true),
        holes: [],
        normal: { x: z * up, y: inward ? -inward : 0, z: -x * up },
        material: run.material,
        behind: run.behind,
        openings: run.openings.flatMap(({ id, ring, to, placement }) => {
          const { left, right, top, bottom } = faceRectangle(ring);
          const near = way > 0 ? low - from : from - high;
          const far = way > 0 ? high - from : from - low;
          if (near >= right || far <= left) return [];
          const pieces = near <= left && far >= right ? [ring] : cutFace([
            { x: near, y: bottom }, { x: far, y: bottom }, { x: far, y: top }, { x: near, y: top },
          ], ring);
          return pieces.map((part) => ({ id, outline: lay(part, false), to, placement }));
        }),
      },
    ];
  });
}

/** A straight run of wall along one side of a room. */
interface IRun {
  readonly id: string;
  /** Its two ends on the wall's centre line, in the order of the wall's own frame. */
  readonly a: Pick<IAutoMovieVector3, "x" | "z">;
  readonly b: Pick<IAutoMovieVector3, "x" | "z">;
  readonly material: AutoMovieModelMaterial | null;
  readonly behind: string | null;
  readonly length: number;
  /** Degrees by which it leans toward its `+Z`. */
  readonly lean: number;
  /** Its face, from `a` along the run and up from the floor. */
  readonly outline: readonly IAutoMovieVector2[];
  /** How its ends run on with the height. */
  readonly ends: readonly [IWallEnd, IWallEnd];
  /** Openings, measured as the face is. */
  readonly openings: readonly {
    readonly id: string;
    readonly ring: readonly IAutoMovieVector2[];
    readonly to: string | null;
    readonly placement: string | null;
  }[];
}
