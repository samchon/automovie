import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IRoot } from "./IRoot";

/**
 * Create a position digester that defers the empty-positions encoding until first demand
 * and reuses it across unlocated declarations.
 *
 * The keys of a copied record and of a copied map stand in one order, so the path of a map entry
 * is its place in that order, however the author wrote the entries down.
 */
export function createPositionsDigester(): (
  data: object,
  locations: IRoot["locations"],
  orders?: IRoot["orders"],
) => string {
  let emptyPositionsDigest: string | undefined;

  return function digestPositions(
    data: object,
    locations: IRoot["locations"],
    orders?: IRoot["orders"],
  ): string {
    const count = locations.size + (orders?.size ?? 0);
    if (count === 0) {
      emptyPositionsDigest ??= AutoMovieGeometryPicture.digestAutoMovieBytes(
        AutoMovieGeometryPlainContentOperations.encodePlainContent([]).bytes,
      );
      return emptyPositionsDigest;
    }
    const positions: unknown[] = [];
    const path: (string | number)[] = [];
    /** What holds no position. It may stand at many places, and is looked through at the first. */
    const bare: Set<object> = new Set();

    function visit(item: unknown): void {
      if (
        positions.length === count ||
        item === null ||
        typeof item !== "object" ||
        bare.has(item) ||
        ArrayBuffer.isView(item) ||
        item instanceof ArrayBuffer
      )
        return;
      const before: number = positions.length;
      const location = locations.get(item);
      if (location !== undefined) positions.push([[...path], location]);
      const order = orders?.get(item);
      if (order) positions.push([[...path], [...order.keys()]]);
      if (item instanceof Map) {
        let index: number = 0;
        for (const child of item.values()) step(index++, child);
      } else if (Array.isArray(item))
        for (let i: number = 0; i < item.length; ++i) step(i, item[i]);
      else
        for (const name of Object.keys(item))
          step(name, (item as Readonly<Record<string, unknown>>)[name]);
      if (positions.length === before) bare.add(item);
    }

    function step(name: string | number, child: unknown): void {
      if (child === null || typeof child !== "object") return;
      path.push(name);
      visit(child);
      path.pop();
    }

    visit(data);
    return AutoMovieGeometryPicture.digestAutoMovieBytes(
      AutoMovieGeometryPlainContentOperations.encodePlainContent(positions).bytes,
    );
  };
}
