import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanObstacle } from "./prepareHumanObstacle";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

function kerbContext(
  affordances: readonly IAutoMovieAffordance[],
  yaw: number = 0,
) {
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
  return {
    offset: 2,
    prop(subject: string): IAutoMovieMotionHumanPropReader {
      assert.equal(subject, "kerb");
      return {
        prop: {
          subject: "kerb",
          frame: { position: { x: 1, y: 0.1, z: 3 }, rotation },
          points: {},
          affordances: [...affordances],
        },
        frame(t: number) {
          assert.equal(t, 2);
          return { position: { x: 1, y: 0.1, z: 3 }, rotation };
        },
      };
    },
  };
}

describe("prepareHumanObstacle", () => {
  test("measures height and depth from edge/top affordances and picks the near side facing the performer", () => {
    const read = prepareHumanObstacle(
      kerbContext([
        {
          id: "edge",
          kind: "surface",
          frame: { translation: { x: 0, y: 0.2, z: 0.15 }, rotation: IDENTITY, scale: SCALE },
          extent: null,
        },
        {
          id: "top",
          kind: "surface",
          frame: { translation: { x: 0, y: 0.2, z: 0 }, rotation: IDENTITY, scale: SCALE },
          extent: null,
          depth: 0.3,
        },
      ]),
      "kerb",
    );

    // Default / approaching from +Z front (z = 4) sees near edge z = 3.15; approaching from behind (z = 2) sees far edge 3.15 - 0.3 = 2.85.
    const front = read({ x: 1, y: 0.1, z: 4 });
    assert.ok(nclose(front.height, 0.2, 1e-12));
    assert.ok(nclose(front.depth, 0.3, 1e-12));
    assert.ok(vclose(front.at, { x: 1, y: 0.1, z: 3.15 }, 1e-12));

    const rear = read({ x: 1, y: 0.1, z: 2 });
    assert.ok(vclose(rear.at, { x: 1, y: 0.1, z: 2.85 }, 1e-12));
  });

  test("refuses props missing edge/top, missing depth, or having non-positive height/depth", () => {
    assert.throws(
      () => prepareHumanObstacle(kerbContext([]), "kerb"),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "obstacle",
    );
    assert.throws(
      () =>
        prepareHumanObstacle(
          kerbContext([
            {
              id: "edge",
              kind: "surface",
              frame: { translation: { x: 0, y: 0.2, z: 0 }, rotation: IDENTITY, scale: SCALE },
              extent: null,
            },
          ]),
          "kerb",
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "obstacle",
    );
    assert.throws(
      () =>
        prepareHumanObstacle(
          kerbContext([
            {
              id: "top",
              kind: "surface",
              frame: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: SCALE },
              extent: null,
            },
            {
              id: "bar",
              kind: "bar",
              frame: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: SCALE },
              extent: null,
              aperture: 0.1,
            },
          ]),
          "kerb",
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "obstacle",
    );
  });
});
