import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fretStringedConstruction } from "./fretStringedConstruction";

const SCALE: number = 0.645;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("fretStringedConstruction", (): void => {
  test("puts the nut at no distance and the twelfth fret at half the scale, the octave", (): void => {
    near(fretStringedConstruction(SCALE, 0), 0, "nut");
    near(fretStringedConstruction(SCALE, 12), SCALE / 2, "octave");
    near(fretStringedConstruction(SCALE, 24), (3 * SCALE) / 4, "two octaves");
  });

  test("shortens the sounding string by the twelfth root of two at every fret", (): void => {
    for (let fret: number = 1; fret <= 20; ++fret)
      near((SCALE - fretStringedConstruction(SCALE, fret - 1)) / (SCALE - fretStringedConstruction(SCALE, fret)), Math.pow(2, 1 / 12), `fret ${fret}`);
  });

  test("scales with the scale length", (): void => {
    near(fretStringedConstruction(2 * SCALE, 5), 2 * fretStringedConstruction(SCALE, 5), "fret 5");
  });
});
