import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { countLeastUnits } from "../../test/engine/countLeastUnits";
import { exactTriangleSquareOracle } from "../../test/engine/exactTriangleSquareOracle";
import { makeRng } from "../../test/engine/makeRng";
import { encloseChordDistance64 } from "./encloseChordDistance64";

describe("encloseChordDistance64", () => {
  test("encloses the exact distance of the farther control at every size and offset", () => {
    const random = makeRng(17);
    for (const size of [2 ** -1060, 2 ** -520, 1, 2 ** 520, 2 ** 1000])
      for (const offset of [0, 2 ** 10])
        for (let round: number = 0; round < 24; ++round) {
          const point = (): AutoMovieVector3Tuple => [size * (random() + offset), size * (random() - offset), size * (random() + offset)];
          const net: AutoMovieVector3Tuple[] = [point(), point(), point(), point()];
          // Every sixth chord has both ends in one place.
          if (round % 6 === 0) net[3] = [...net[0]!];
          const [low, high] = encloseChordDistance64(net);
          const ends: AutoMovieVector3Tuple[] = [net[0]!, net[3]!, net[3]!];
          const [first, second] = [exactTriangleSquareOracle(net[1]!, ends), exactTriangleSquareOracle(net[2]!, ends)];
          const { numerator, denominator } =
            first.numerator * second.denominator >= second.numerator * first.denominator ? first : second;
          const square = (value: number): bigint => countLeastUnits(value) * countLeastUnits(value) * denominator;
          const place: string = `size ${size} at ${offset}: ${low}, ${high}`;
          assert.ok(low <= 0 || square(low) <= numerator, place);
          assert.ok(square(high) >= numerator, place);
          // The figure is smaller than two sizes, wherever it stands. A chord below the normal
          // range has no accurate direction, so its bounds may be as wide as the chord.
          if (size > 2 ** -1000) assert.ok(high - low <= 1e-13 * size, place);
        }
  });
});
