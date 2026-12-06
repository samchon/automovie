import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareHumanObjectPoint } from "./prepareHumanObjectPoint";

describe("prepareHumanObjectPoint", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const quarterZ = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, Math.PI / 2);

  test("returns undefined for missing points and resolves articulated point translations and rotated normals", () => {
    const lidProp: IAutoMovieMotionHumanProp = {
      subject: "chest",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {
        latch: { point: { x: 0, y: 0.4, z: 0.2 }, normal: { x: 0, y: 1, z: 0 } },
      },
      affordances: [
        {
          id: "latch",
          kind: "point",
          frame: { translation: { x: 0, y: 0.4, z: 0.2 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
      ],
      articulate: (travel) => ({
        affordances: [
          {
            id: "latch",
            kind: "point",
            frame: {
              translation: { x: 0, y: 0.4 + (travel.open ?? 0), z: 0.2 },
              rotation: quarterZ,
              scale: { x: 1, y: 1, z: 1 },
            },
            extent: null,
          },
        ],
        shapes: [],
      }),
    };

    assert.equal(prepareHumanObjectPoint(lidProp, "missing"), undefined);

    const latch = prepareHumanObjectPoint(lidProp, "latch")!;
    assert.ok(vclose(latch.rest.point, { x: 0, y: 0.4, z: 0.2 }, 1e-12));
    const moved = latch.articulated!({ open: 0.1 });
    assert.ok(vclose(moved.point, { x: 0, y: 0.5, z: 0.2 }, 1e-12));
    assert.ok(vclose(moved.normal, { x: -1, y: 0, z: 0 }, 1e-12));
  });
});
