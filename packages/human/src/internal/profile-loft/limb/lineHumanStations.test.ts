import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineHumanStations } from "./lineHumanStations";

/** A high hip, a waist and ribs, at places of a trunk that lie unevenly. */
const PLACES: readonly number[] = [0.773, 1.346, 1.804, 2.018];
const SIZES: readonly number[] = [1050, 1000, 1100, 1140];

describe("lineHumanStations", (): void => {
  test("passes through each station and is narrowest at the waist's own", (): void => {
    const line: (place: number) => number = lineHumanStations(PLACES, SIZES);
    PLACES.forEach((place, i) => assert.ok(Math.abs(line(place) - SIZES[i]!) < 1e-9));
    for (let place: number = PLACES[0]!; place < PLACES[3]!; place += 0.01) assert.ok(line(place) >= 1000 - 1e-9, `${line(place)} at ${place}`);
  });

  test("runs on beside a tube of one size without a pinch", (): void => {
    const line: (place: number) => number = lineHumanStations([0, 1, 1.4, 2], [90, 60, 50, 50]);
    let before: number = line(0);
    for (let place: number = 0.01; place <= 2; place += 0.01) {
      const size: number = line(place);
      assert.ok(size <= before + 1e-9 && size >= 50 - 1e-9, `${size} after ${before} at ${place}`);
      before = size;
    }
  });

  test("bends at a corner alone, where a chest falls to the notch and a throat rises from it", (): void => {
    const line: (place: number) => number = lineHumanStations([0, 1, 2, 2.4, 3], [40, 30, 10, 14, 20], 2);
    for (let place: number = 2; place <= 3; place += 0.05) assert.ok(Math.abs(line(place) - (10 + 10 * (place - 2))) < 1e-9, `${line(place)} at ${place}`);
    assert.ok(line(1.9) > 11, "the chest still falls just before the notch");
    assert.equal(line(1), 30);
  });

  test("goes straight on beyond both ends", (): void => {
    const line: (place: number) => number = lineHumanStations(PLACES, SIZES);
    for (const [end, beyond] of [[PLACES[0]!, -0.2], [PLACES[3]!, 0.2]] as const) {
      const [once, twice]: [number, number] = [line(end + beyond) - line(end), line(end + 2 * beyond) - line(end)];
      assert.ok(once !== 0 && Math.abs(twice - 2 * once) < 1e-9);
    }
  });
});
