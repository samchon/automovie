import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeOnOvalCourse } from "./placeOnOvalCourse";
import { sampleOvalRailOvalCourse } from "./sampleOvalRailOvalCourse";

const OVAL = { centre: { x: 4, y: 0.5, z: -2 }, heading: 30, straight: 40, radius: 12 };
const LAP: number = 2 * 40 + 2 * Math.PI * 12;

describe("sampleOvalRailOvalCourse", (): void => {
  test("samples the rail every spacing from its start, one lap, without repeating the start", (): void => {
    const points = sampleOvalRailOvalCourse(OVAL, 2);
    assert.equal(points.length, Math.ceil(LAP / 2));
    points.forEach((p, k: number): void => assert.deepEqual(p, placeOnOvalCourse(OVAL, 2 * k, 0), `sample ${k}`));
  });

  test("stops before a sample would land on the start again", (): void => {
    // 2 π 12 + 80 split into 8 equal steps: the eighth would close the lap.
    const points = sampleOvalRailOvalCourse(OVAL, LAP / 8);
    assert.equal(points.length, 8);
    const [start] = points;
    const last = points[7];
    assert(start !== undefined && last !== undefined, "eight samples");
    assert(AutoMovieEngineVector3.distance(last, start) > 1, "the last sample is not the start");
  });

  test("keeps every sample on the course's level", (): void => {
    for (const p of sampleOvalRailOvalCourse(OVAL, 5)) assert.equal(p.y, OVAL.centre.y);
  });
});
