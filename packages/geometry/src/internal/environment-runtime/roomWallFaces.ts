import type {
  AutoMovieModelMaterial,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoomFace } from "./IRoomFace";

/**
 * Lay the inner faces of the walls along one side of a room, in the building's frame.
 *
 * A side runs between two corners of the room's outline, the room on its left. At a
 * corner its faces end where the inner faces of both walls meet, and between two runs
 * on the wall's centre line.
 *
 * @param side The two corners on the centre line.
 * @param inner The same corners on the inner face, at the height of the floor.
 */
export function roomWallFaces(
  side: readonly [IAutoMovieVector3, IAutoMovieVector3], inner: readonly [IAutoMovieVector3, IAutoMovieVector3],
  height: number, runs: readonly IRun[],
): IRoomFace[] {
  const [p, q] = side;
  const length: number = Math.hypot(q.x - p.x, q.z - p.z);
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
  const rectangle = (
    low: number,
    high: number,
    bottom: number,
    top: number,
  ): IAutoMovieVector3[] =>
    ([[high, bottom], [low, bottom], [low, top], [high, top]] as const).map((
      [s, rise],
    ) =>
      ({ x: inner[0].x + x * (s - start), y: inner[0].y + rise, z: inner[0].z + z * (s - start) }));
  return runs.flatMap((run): IRoomFace[] => {
    const ends: readonly number[] = [corner(run.a), corner(run.b)];
    const low: number = Math.min(...ends);
    const high: number = Math.max(...ends);
    if (low >= high) return [];
    const from: number = along(run.a);
    const way: number = Math.sign(along(run.b) - from);
    return [
      {
        id: run.id,
        kind: "wall",
        outline: rectangle(low, high, 0, height),
        holes: [],
        normal: { x: z, y: 0, z: -x },
        material: run.material,
        behind: run.behind,
        openings: run.openings.flatMap(
          ({ id, left, right, bottom, top, to, placement }) => {
            const near: number = Math.max(low, from + (way > 0 ? left : -right));
            const far: number = Math.min(high, from + (way > 0 ? right : -left));
            return near < far
              ? [
                  {
                    id,
                    outline: rectangle(near, far, bottom, top),
                    to,
                    placement,
                  },
                ]
              : [];
          },
        ),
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
  /** Openings, measured from `a` along the run and from the floor. */
  readonly openings: readonly {
    readonly id: string;
    readonly left: number;
    readonly right: number;
    readonly bottom: number;
    readonly top: number;
    readonly to: string | null;
    readonly placement: string | null;
  }[];
}
