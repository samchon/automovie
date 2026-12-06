import type { IAutoMovieMotionChain, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readLeggedArticulationSide } from "./readLeggedArticulationSide";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about +Y, which carries +Z to +X. */
const Y90: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

/** A free link at `position` from its parent, turned by `rotation` at rest. */
function link(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = IDENTITY): IAutoMovieMotionChain.ILink {
  return {
    link: "link",
    rest: { position, rotation },
    axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
    limit: { type: "free" },
  };
}

function near(actual: IAutoMovieVector3 | null, expected: IAutoMovieVector3): void {
  assert.ok(actual !== null);
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12);
}

/** A thigh at the hip, a knee 0.1 m forward of the hip-to-ankle line, and a foot. */
const BENT: IAutoMovieMotionChain.ILink[] = [
  link({ x: 0, y: 0, z: 0 }),
  link({ x: 0, y: -0.5, z: 0.1 }),
  link({ x: 0, y: -0.5, z: -0.1 }),
];

describe("readLeggedArticulationSide", () => {
  test("reads a three-link chain's knee side off its hip-to-ankle line", () => {
    // The ankle lies 1 m below the hip, so the knee's offset (0, -0.5, 0.1)
    // keeps only its +Z part across that line.
    near(readLeggedArticulationSide(BENT), { x: 0, y: 0, z: 1 });
    // A knee behind the line bends to -Z.
    near(
      readLeggedArticulationSide([BENT[0]!, link({ x: 0, y: -0.5, z: -0.1 }), link({ x: 0, y: -0.5, z: 0.1 })]),
      { x: 0, y: 0, z: -1 },
    );
  });

  test("reads the pair before the next-to-last link in the frame that carries it", () => {
    // Five links: the pair is links 1 and 2, the line ends at link 3, and the
    // side is stated in link 0's turned frame, where it is still +Z.
    const chain: IAutoMovieMotionChain.ILink[] = [
      link({ x: 0.3, y: 0, z: 0 }, Y90),
      ...BENT,
      link({ x: 0, y: -0.2, z: 0 }),
    ];
    near(readLeggedArticulationSide(chain), { x: 0, y: 0, z: 1 });
    // Four links read the first pair, as three do.
    near(readLeggedArticulationSide([...BENT, link({ x: 0, y: -0.2, z: 0 })]), { x: 0, y: 0, z: 1 });
  });

  test("names no side for a straight pair or a line of no length", () => {
    assert.equal(
      readLeggedArticulationSide([link({ x: 0, y: 0, z: 0 }), link({ x: 0, y: -0.5, z: 0 }), link({ x: 0, y: -0.5, z: 0 })]),
      null,
    );
    assert.equal(
      readLeggedArticulationSide([link({ x: 0, y: 0, z: 0 }), link({ x: 0, y: -0.5, z: 0.1 }), link({ x: 0, y: 0.5, z: -0.1 })]),
      null,
    );
  });
});
