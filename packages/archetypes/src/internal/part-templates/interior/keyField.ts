import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { PartPoint } from "../mechanism/PartPoint";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { pressedKey } from "./pressedKey";

/**
 * Square keys in rows on an upright face toward `+Z`, `key1` and on from the upper left as a
 * person before them reads, each pressed in by its own slide.
 *
 * @param field Keys side by side and one above another, the way from one to the next, the side
 *   of a cap, how far it stands out and how far it goes in, metres.
 * @param middle The middle of the field on the face that carries the caps.
 */
export function keyField(
  field: Readonly<{
    columns: number;
    rows: number;
    pitch: number;
    size: number;
    depth: number;
    travel: number;
  }>,
  middle: PartPoint,
  panel?: { readonly fitted: IAutoMoviePartAssembly.IGroupBody; readonly empty: IAutoMoviePartAssembly.IGroupBody },
): IAutoMoviePartAssembly.IGroup {
  const { columns, rows, pitch, size, depth, travel } = field;
  const [x, y, z] = middle;
  const name = "key{column.number}";
  const prefix = panel ? "keypad" : "key";
  const reason = panel ? "A keypad has a key." : "A panel has a key.";
  const column = { dimension: "{column}" };
  const row = { dimension: "{row}" };
  const cap = pressedKey(name, [size, size], [
    plus(x, times(minus(column, times(0.5, minus(columns, 1))), pitch)),
    plus(y, times(minus(times(0.5, minus(rows, 1)), row), pitch)),
    z,
  ], depth, travel);
  const across = { name: `${prefix}Columns`, value: columns, least: 1, reason };
  return {
    index: "row",
    count: { name: `${prefix}Rows`, value: rows, least: 1, reason },
    each: { groups: [{
      index: "column",
      count: across,
      each: memberGroup({ members: { body: {}, [name]: cap } }),
    }] },
    ...(panel && {
      atFirst: { groups: [{ index: "board", count: across, atFirst: panel.fitted, empty: panel.empty }] },
    }),
    empty: { ...panel?.empty, groups: [{ index: "column", count: across }] },
  };
}
