import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MEASURE_RANGES } from "./HUMAN_MEASURE_RANGES";
import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";
import { seekHumanMeasure } from "./seekHumanMeasure";

const LEG: Readonly<Record<string, AutoMovieVector3Tuple>> = { leftLowerLeg: [110, 470, 20], leftFoot: [120, 80, 0] };
/** A height is asked for to this many millimetres. */
const HEIGHT: number = 2;

test("the greatest and the least girth of a shank are found where they lie", (): void => {
  for (const [calf, ankle] of [[330, 130], [290, 105]] as const) {
    // A shank whose girth has one crest and one valley.
    const girth = ({ point: [, height] }: IHumanMeasurePlane): number =>
      height > (calf + ankle) / 2 ? 350 - (height - calf) * (height - calf) / 400 : 210 + (height - ankle) * (height - ankle) / 400;
    const [most, least]: IHumanMeasurePlane[] = [HUMAN_MEASURE_RANGES.calfCircumference, HUMAN_MEASURE_RANGES.ankleCircumference]
      .map((range) => seekHumanMeasure(range({ joints: LEG }), girth));
    assert.ok(Math.abs(most!.point[1] - calf) <= HEIGHT, `${most!.point[1]} for ${calf}`);
    assert.ok(Math.abs(least!.point[1] - ankle) <= HEIGHT, `${least!.point[1]} for ${ankle}`);
    assert.deepEqual(most!.normal, [0, 1, 0]);
  }
});
