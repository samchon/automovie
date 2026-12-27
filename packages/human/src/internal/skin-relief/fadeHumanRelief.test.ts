import { AutoMovieGeometryMath } from "@automovie/geometry";
import { expect, test } from "vitest";

import { fadeHumanRelief } from "./fadeHumanRelief";

test("a stored fade is the exponential within a millionth, and nothing beyond its end", (): void => {
  for (let power: number = 0; power <= 12; power += 0.013)
    expect(Math.abs(fadeHumanRelief(power) / AutoMovieGeometryMath.exp(-power) - 1), `power ${power}`).toBeLessThan(1e-6);
  expect(fadeHumanRelief(0)).toBe(1);
  expect(fadeHumanRelief(12.1)).toBe(0);
  expect(fadeHumanRelief(Infinity)).toBe(0);
});
