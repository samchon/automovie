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
  let rates: number = 0;
  let inner: AutoMovieResolvedNumbers<IAutoMovieStagingMeasure> = measure;
  while (inner.type === "rate") {
    inner = inner.of;
    ++rates;
  }
  let built: IMeasureReader;
  switch (inner.type) {
    case "distance": {
      const from: IAutoMovieResolvedFrame = walk.frame();
      built = {
        type: "distance",
        from,
        to: walk.frame(),
        along: inner.along ?? null,
      };
      break;
    }
    case "angle": {
      const from: IAutoMovieResolvedFrame = walk.frame();
      const { axisA, axisB, about } = inner;
      built = {
        type: "angle",
        from,
        to: walk.frame(),
        axisA,
        axisB,
        about: about ?? null,
      };
      break;
    }
    case "coordinate":
    case "effort":
      built = { type: inner.type, use: walk.coordinate() };
      break;
    case "clearance": {
      const a = walk.set();
      built = { type: "solids", a, b: walk.set(), inside: false };
      break;
    }
    case "inside": {
      const a = walk.set();
      built = { type: "solids", a, b: walk.set(), inside: true };
      break;
    }
    case "comfort": {
      const body: number = walk.body();
      built = {
        type: "comfort",
        body,
        by: inner.by?.map(() => walk.coordinate()) ?? null,
      };
      break;
    }
    case "cover": {
      const of: IAutoMovieResolvedFrame = walk.frame();
      built = { type: "cover", of, on: walk.frame() };
      break;
    }
    case "support":
      built = {
        type: "support",
        bodies: Int32Array.from(inner.bodies, () => walk.body()),
      };
      break;
    case "slip":
      built = { type: "slip", relation: walk.named() };
      break;
    case "travel": {
      const frame: IAutoMovieResolvedFrame = walk.frame();
      const seen: IAutoMovieResolvedFrame = walk.frame();
      built = { type: "travel", frame, in: seen, since: walk.moment() };
      break;
    }
    case "load":
      built = { type: "load", relation: walk.named(), part: inner.part };
      break;
    case "power":
      built = { type: "power", body: walk.body() };
      break;
    case "volume": {
      const of = walk.set();
      built = { type: "volume", of, plane: walk.frame() };
      break;
    }
  }
  // Write outermost rate first and innermost base measure last, matching declaration order.
  const chain: IMeasureReader[] = new Array<IMeasureReader>(rates + 1);
  chain[rates] = built;
  for (let i = rates - 1; i >= 0; --i)
    chain[i] = { type: "rate", of: chain[i + 1]! };
  readers.push(...chain);
  return chain[0]!;
}
