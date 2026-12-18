import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IBoxRow } from "./IBoxRow";

/** The parts and the connections that a table of boxes states. */
export function declareBoxes(rows: readonly IBoxRow[]): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
} {
  return {
    parts: rows.map(
      ({ size: [width, height, depth], on, by, ...part }) => ({
        ...part,
        shape: { type: "box", width, height, depth },
      }),
    ),
    connections: rows.map(({ id, on, by }) => ({
      parent: on,
      child: by === undefined ? { part: id } : { part: id, align: by },
    })),
  };
}
