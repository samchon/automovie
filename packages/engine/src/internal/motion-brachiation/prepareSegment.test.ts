import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICourseSample } from "./ICourseSample";
import { prepareCourseFrame } from "./prepareCourseFrame";
import { prepareSegment } from "./prepareSegment";

describe("prepareSegment", () => {
  test("reads its phase on the phase clock from the segment start", () => {
    const at = (t: number): ICourseSample => ({ x: t, y: -t, vx: 1, vy: -1, ax: 0, ay: 0 });
    const segment = prepareSegment(2, prepareCourseFrame({ x: 1, y: 0, z: 0 })({ x: 10, y: 5, z: 0 }), at);
    assert.equal(segment.start, 2);
    assert.deepEqual(segment.at(5).transform.position, { x: 13, y: 2, z: 0 });
    assert.deepEqual(segment.at(2).transform.position, { x: 10, y: 5, z: 0 });
  });
});
