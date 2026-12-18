import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { stationModelLoft } from "./stationModelLoft";

/** A flat blade by its heights and its left and right edges. */
function blade(
  ...sections: readonly (readonly [number, number, number])[]
): IAutoMovieModelShapeLoft {
  return {
    type: "loft",
    outer: sections.map(([y, left, right]): IAutoMovieVector3[] => [
      { x: left, y, z: -0.02 },
      { x: right, y, z: -0.02 },
      { x: right, y, z: 0.02 },
      { x: left, y, z: 0.02 },
    ]),
  };
}

function axes(frame: IAutoMovieRigidTransform): {
  readonly along: IAutoMovieVector3;
  readonly out: IAutoMovieVector3;
} {
  return {
    along: rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }),
    out: rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
  };
}

describe("stationModelLoft", () => {
  const leaning = blade([0, -0.1, 0.1], [1, -0.1, 0.1], [2, -0.2, 1.1]);

  it("stands midway up the cutting edge, square to it and along it", () => {
    const frame = stationModelLoft(leaning, { section: 1.5, angle: 0 });
    assert.ok(vclose(frame.position, { x: 0.6, y: 1.5, z: 0 }, 1e-12));
    const half: number = Math.SQRT1_2;
    assert.ok(vclose(axes(frame).along, { x: half, y: half, z: 0 }, 1e-12));
    assert.ok(vclose(axes(frame).out, { x: half, y: -half, z: 0 }, 1e-12));
  });

  it("faces away from the blade on its back, whichever way its corners run", () => {
    const turned: IAutoMovieModelShapeLoft = {
      type: "loft",
      outer: leaning.outer.map((section) => [
        ...(section as readonly IAutoMovieVector3[]),
      ].reverse()),
    };
    for (const shape of [leaning, turned]) {
      const frame = stationModelLoft(shape, { section: 1.5, angle: 180 });
      assert.ok(vclose(frame.position, { x: -0.15, y: 1.5, z: 0 }, 1e-12));
      assert.ok(axes(frame).out.x < 0);
      assert.ok(axes(frame).along.y > 0);
    }
  });

  it("ends on the middle of the last section, even one drawn to an edge", () => {
    const tip = stationModelLoft(blade([0, -0.1, 0.1], [1, 0.3, 0.3]), {
      section: 1,
    });
    assert.ok(vclose(tip.position, { x: 0.3, y: 1, z: 0 }, 1e-12));
    const { along, out } = axes(tip);
    assert.ok(nclose(along.x / along.y, 0.3, 1e-12));
    assert.ok(nclose(along.x * out.x + along.y * out.y + along.z * out.z, 0, 1e-12));
    assert.ok(out.x > 0 && nclose(out.z, 0, 1e-12));
  });

  it("reads the angle from X toward Z, as a round section lays its corners", () => {
    const cup: IAutoMovieModelShapeLoft = {
      type: "loft",
      outer: [
        { y: 0, radius: 0.03, segments: 8 },
        { y: 0.1, radius: 0.05, segments: 8 },
      ],
    };
    const { position } = stationModelLoft(cup, { section: 1, angle: 90 });
    assert.ok(vclose(position, { x: 0, y: 0.1, z: 0.05 }, 1e-12));
  });

  it("refuses a section the loft has not, a wall and leaning sections", () => {
    assert.throws(() => stationModelLoft(leaning, { section: 2.1 }), /off the loft/);
    assert.throws(() => stationModelLoft(leaning, { section: NaN }), /off the loft/);
    assert.throws(
      () => stationModelLoft({ ...leaning, inner: leaning.outer }, { section: 0 }),
      /wall/,
    );
    const tilted: IAutoMovieModelShapeLoft = {
      type: "loft",
      outer: leaning.outer.map((section) =>
        (section as readonly IAutoMovieVector3[]).map(({ x, y, z }) => ({
          x: y,
          y: x,
          z,
        })),
      ),
    };
    assert.throws(
      () => stationModelLoft(tilted, { section: 0, angle: 0 }),
      /level/,
    );
  });
});
