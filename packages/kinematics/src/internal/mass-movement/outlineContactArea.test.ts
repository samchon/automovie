import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISitePlace } from "./ISitePlace";
import { outlineContactArea } from "./outlineContactArea";

const frameAt = (x: number, isTurned: boolean = false): IAutoMovieRigidTransform => ({
  position: { x, y: 0, z: 0 },
  rotation: isTurned ? { x: 0, y: 0, z: 1, w: 0 } : { x: 0, y: 0, z: 0, w: 1 },
});

/** A flat side of 0.2 m by 0.4 m. */
const flat = (at: IAutoMovieRigidTransform): ISitePlace => ({
  at,
  solid: null,
  site: {
    id: "face",
    on: { type: "link", id: "part", frame: frameAt(0) },
    surface: {
      type: "patch",
      outline: [{ x: -0.1, z: -0.2 }, { x: 0.1, z: -0.2 }, { x: 0.1, z: 0.2 }, { x: -0.1, z: 0.2 }],
    },
  },
});
const bare = (at: IAutoMovieRigidTransform): ISitePlace => ({ at, site: null, solid: null });

test("a frame without a site bears a flat side wherever that side lies, and beside a flat side it is not borne", (): void => {
  // One level frame between two feet, or under a crate, bears each of them where it stands.
  for (const beside of [-0.3, 0.3]) {
    const area = outlineContactArea(bare(frameAt(0)), flat(frameAt(beside, true)), 1e-4);
    assert.ok(typeof area !== "string", `borne ${beside} m beside the frame: ${JSON.stringify(area)}`);
    assert.deepEqual(area.corners, [{ x: beside, y: 0, z: 0 }]);
    assert.ok(area.normal !== null && area.normal.y > 1 - 1e-12);
  }

  // Within the outline it presses where the frame is.
  const within = outlineContactArea(bare(frameAt(0.05)), flat(frameAt(0, true)), 1e-4);
  assert.ok(typeof within !== "string");
  assert.equal(within.corners.length, 1);
  assert.ok(Math.abs(within.corners[0]!.x - 0.05) < 1e-12);

  // A flat side that bears has a border, and what lies beyond it does not lie on it.
  assert.match(String(outlineContactArea(flat(frameAt(0)), bare(frameAt(0.3)), 1e-4)), /does not lie on face/);
  assert.ok(typeof outlineContactArea(flat(frameAt(0)), bare(frameAt(0.05)), 1e-4) !== "string");
});
