import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";

/** A telephone keypad numbered from the upper left across each successive row. */
export function keyGrid<D extends string>(
  field: Readonly<{
    rows: number;
    columns: number;
    pitch: number;
    depth: number;
    size: number;
    color: string;
    travel: number;
    density?: number;
  }>,
  middle: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, D>,
  panel?: IAutoMovieModelDeclaration.IGroupBody<D>,
): IAutoMovieModelDeclaration.IGroup<D> {
  const { columns, rows, pitch, size, depth, color, travel, density } = field;
  const from = (count: number, index: IAutoMovieCountedGroup.Index) =>
    scaled<IAutoMovieCountedGroup.Index>(
      difference<IAutoMovieCountedGroup.Index>({ dimension: index }, scaled<never>(0.5, difference<never>(count, 1))),
      pitch,
    );
  const part = "key{column.number}-cap";
  const prefix = panel ? "keypad" : "key";
  const reason = panel ? "A keypad has a key." : "A panel has a key.";
  const across = { name: `${prefix}Columns`, value: columns, least: 1, reason };
  return {
    index: "row",
    count: { name: `${prefix}Rows`, value: rows, least: 1, reason },
    empty: { groups: [{ count: across, index: "column" }] },
    ...(panel && { atFirst: { groups: [{ count: across, index: "board", atFirst: panel }] } }),
    each: { groups: [{
      count: across,
      index: "column",
      each: {
        parts: [{
          id: part,
          shape: { type: "box", width: size, height: size, depth },
          color,
          ...(density === undefined ? {} : { density }),
        }],
        connections: [{
          parent: {
            ...middle,
            reach: { x: from(columns, "{column}"), y: scaled<IAutoMovieCountedGroup.Index>(-1, from(rows, "{row}")) },
          },
          child: { part, align: { z: panel ? "max" : "min" } },
        }],
        joints: [{
          id: "key{column.number}",
          kind: "slider",
          axis: PRESSED,
          label: "button",
          at: {
            part, align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          travel,
          carries: [part],
          rides: null,
        }],
      },
    }] },
  };
}
