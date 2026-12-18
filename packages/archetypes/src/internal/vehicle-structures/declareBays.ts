import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { IBaysRow } from "./IBaysRow";

/**
 * A wall's run of posts, each with the window that fills what it leaves of its
 * step, in the fewest equal steps no longer than `most`.
 */
export function declareBays(row: IBaysRow): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  repeat: IAutoMovieModelRepeat;
} {
  const post: string = `${row.id}-post`;
  const window: string = `${row.id}-window`;
  const line = { x: "center", y: "min" } as const;
  return {
    parts: [
      {
        id: post,
        shape: {
          type: "box",
          width: row.x[1] - row.x[0],
          height: row.y[1] - row.y[0],
          depth: row.post,
        },
        ...row.frame,
      },
      {
        id: window,
        shape: {
          type: "plate",
          width: row.x[1] - row.x[0],
          thickness: row.y[1] - row.y[0],
          from: { part: post, align: { ...line, z: "max" } },
          // The next step's frame, which the last copy of a line still has;
          // its post's own next copy would not exist.
          to: {
            part: null,
            copy: "next",
            offset: { x: (row.x[1] - row.x[0]) / 2 },
          },
          lies: "above",
        },
        ...row.glass,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: post, align: { x: "min", y: "min", z: "min" } },
      },
    ],
    repeat: {
      parts: [post, window],
      at: {
        part: null,
        offset: { x: row.x[0], y: row.y[0], z: row.z[0] },
      },
      course: {
        type: "line",
        along: "z",
        align: "min",
        length: row.z[1] - row.z[0],
        space: "start",
      },
      spacing: { most: row.most },
    },
  };
}
