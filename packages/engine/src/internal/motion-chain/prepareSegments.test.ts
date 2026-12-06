import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLink } from "./prepareLink";
import { prepareSegments } from "./prepareSegments";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const links = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: -3, z: 4 },
].map((position, i) => prepareLink({ link: `l${i}`, rest: { position, rotation: identity }, limit: { type: "free" } }));

describe("prepareSegments", () => {
  test("runs each segment to the next link's origin and the last to the point", () => {
    const point = { x: 0.2, y: 0, z: 0 };
    const segments = prepareSegments(links, point);
    assert.deepEqual(
      segments.map((segment) => [segment.local, segment.length]),
      [
        [{ x: 0, y: -3, z: 4 }, 5],
        [{ x: 0.2, y: 0, z: 0 }, 0.2],
      ],
    );
    // The point is copied, so a later change to it moves nothing.
    point.x = 9;
    assert.equal(segments[1]!.local.x, 0.2);
  });

  test("turns a segment by a link's rotation", () => {
    const s: number = Math.SQRT1_2;
    // A quarter turn about +x carries (0, -3, 4) to (0, -4, -3).
    const turned = prepareSegments(links, { x: 1, y: 0, z: 0 })[0]!.offset({ x: s, y: 0, z: 0, w: s });
    assert.ok(vclose(turned, { x: 0, y: -4, z: -3 }, 1e-12));
  });
});
