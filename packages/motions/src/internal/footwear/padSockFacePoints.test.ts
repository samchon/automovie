import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { padSockFacePoints } from "./padSockFacePoints";
import { SOCK_FACE_PADDING } from "./SOCK_FACE_PADDING";

describe("padSockFacePoints", () => {
  test("pads each endpoint about the centre both ways on x, then y, then z", () => {
    const p: number = SOCK_FACE_PADDING;
    assert.deepEqual(
      padSockFacePoints([{ x: 2, y: 3, z: 4 }], { x: 1, y: 1, z: 1 }),
      [
        { x: 1 + p, y: 2, z: 3 },
        { x: 1 - p, y: 2, z: 3 },
        { x: 1, y: 2 + p, z: 3 },
        { x: 1, y: 2 - p, z: 3 },
        { x: 1, y: 2, z: 3 + p },
        { x: 1, y: 2, z: 3 - p },
      ],
    );
  });

  test("keeps the endpoints in order, six points each", () => {
    const padded: IAutoMovieVector3[] = padSockFacePoints(
      [
        { x: 0, y: 0, z: 0 },
        { x: 5, y: 0, z: 0 },
      ],
      { x: 0, y: 0, z: 0 },
    );
    assert.equal(padded.length, 12);
    assert.equal(padded[0]!.x, SOCK_FACE_PADDING);
    assert.equal(padded[6]!.x, 5 + SOCK_FACE_PADDING);
  });
});
