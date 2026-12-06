import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";
import { restBends } from "./restBends";

const s: number = Math.SQRT1_2;
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function bends(positions: IAutoMovieVector3[], rotations: IAutoMovieQuaternion[], point: IAutoMovieVector3): number[] {
  const links = positions.map((position, i) =>
    prepareLink({ link: `l${i}`, rest: { position, rotation: rotations[i]! }, limit: { type: "free" } }),
  );
  return restBends(prepareReacher(links, prepareSegments(links, point)));
}

describe("restBends", () => {
  test("reads the angle the next link's rest builds between consecutive segments", () => {
    // The second link rests a quarter turn about +z, so its segment (+x in its
    // frame) runs along +y against the first segment's +x.
    const read = bends(
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
      [identity, { x: 0, y: 0, z: s, w: s }],
      { x: 1, y: 0, z: 0 },
    );
    assert.equal(read.length, 2);
    assert.ok(nclose(read[0]!, 90, 1e-12));
    assert.equal(read[1], 0);
  });

  test("reads no bend for a straight rest or a segment without length", () => {
    assert.deepEqual(
      bends([{ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }], [identity, identity], { x: 0, y: -1, z: 0 }),
      [0, 0],
    );
    assert.deepEqual(
      bends([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], [identity, identity], { x: 0, y: -1, z: 0 }),
      [0, 0],
    );
  });
});
