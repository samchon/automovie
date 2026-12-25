import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import type { IMeasureReader } from "./IMeasureReader";
import type { StatementWalk } from "./StatementWalk";

/**
 * Take one measure of a statement and write it to the end of `readers`.
 *
 * A rate stands before the measure that it is of, because the declaration does. It holds
 * the same measure inside.
 */
export function walkMeasure(
  walk: StatementWalk,
  measure: AutoMovieResolvedNumbers<IAutoMovieStagingMeasure>,
  readers: IMeasureReader[],
): IMeasureReader {
  const place: number = readers.length;
  const add = (reader: IMeasureReader): IMeasureReader => {
    readers[place] = reader;
    return reader;
  };
  switch (measure.type) {
    case "distance": {
      const from: IAutoMovieResolvedFrame = walk.frame();
      return add({
        type: "distance",
        from,
        to: walk.frame(),
        along: measure.along ?? null,
      });
    }
    case "angle": {
      const from: IAutoMovieResolvedFrame = walk.frame();
      const { axisA, axisB, about } = measure;
      return add({
        type: "angle",
        from,
        to: walk.frame(),
        axisA,
        axisB,
        about: about ?? null,
      });
    }
    case "coordinate":
    case "effort":
      return add({ type: measure.type, use: walk.coordinate() });
    case "clearance": {
      const a = walk.set();
      return add({ type: "solids", a, b: walk.set(), inside: false });
    }
    case "inside": {
      const a = walk.set();
      return add({ type: "solids", a, b: walk.set(), inside: true });
    }
    case "comfort": {
      const body: number = walk.body();
      return add({
        type: "comfort",
        body,
        by: measure.by?.map(() => walk.coordinate()) ?? null,
      });
    }
    case "cover": {
      const of: IAutoMovieResolvedFrame = walk.frame();
      return add({ type: "cover", of, on: walk.frame() });
    }
    case "support":
      return add({
        type: "support",
        bodies: Int32Array.from(measure.bodies, () => walk.body()),
      });
    case "slip":
      return add({ type: "slip", relation: walk.named() });
    case "travel": {
      const frame: IAutoMovieResolvedFrame = walk.frame();
      const seen: IAutoMovieResolvedFrame = walk.frame();
      return add({ type: "travel", frame, in: seen, since: walk.moment() });
    }
    case "load":
      return add({ type: "load", relation: walk.named(), part: measure.part });
    case "power":
      return add({ type: "power", body: walk.body() });
    case "volume": {
      const of = walk.set();
      return add({ type: "volume", of, plane: walk.frame() });
    }
    case "rate": {
      // The place of the rate is kept free while the inner measure takes the next one.
      const inner: IMeasureReader[] = [];
      const of: IMeasureReader = walkMeasure(walk, measure.of, inner);
      readers.push({ type: "rate", of }, ...inner);
      return readers[place]!;
    }
  }
}
