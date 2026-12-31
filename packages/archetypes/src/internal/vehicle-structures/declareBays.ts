import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IBaysRow } from "./IBaysRow";

/**
 * A wall's run of posts, each with the window that fills what it leaves of its
 * step, in the fewest equal steps no longer than `most`.
 */
export function declareBays(row: IBaysRow): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never>[];
  repeat: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, never>;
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
          width: row.width,
          height: row.height,
          depth: row.post,
        },
        ...row.frame,
      },
      {
        id: window,
        shape: {
          type: "plate",
          width: row.width,
          thickness: row.height,
          from: { part: post, align: { ...line, z: "max" } },
          // The next step's frame, which the last copy of a line still has;
          // its post's own next copy would not exist.
          to: {
            part: null,
            copy: "next",
            offset: { x: scaled<never>(0.5, row.width) },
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
        offset: { x: row.x, y: row.y },
      },
      course: {
        type: "line",
        along: "z",
        align: "center",
        length: row.length,
        space: "start",
      },
      spacing: { most: row.most },
      ...(row.exclude === undefined ? {} : { fill: { exclude: row.exclude } }),
    },
  };
}
