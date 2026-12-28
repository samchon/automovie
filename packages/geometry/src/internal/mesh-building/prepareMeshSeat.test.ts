import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { nrows, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { buildConvexHull } from "./buildConvexHull";
import { prepareMeshSeat } from "./prepareMeshSeat";

const STILL: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();

/** Turn the `+Z` of a site to the `+X` of the surface. */
const TO_SIDE: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

/** A house 2 m wide and 4 m high whose roof faces `+Z`: its ridge stands at `z = 3` over `x = 0`. */
const ROOF: IAutoMovieMesh = hull([
  [-1, -2, 0], [1, -2, 0], [1, 2, 0], [-1, 2, 0],
  [-1, -2, 2], [1, -2, 2], [1, 2, 2], [-1, 2, 2], [0, -2, 3], [0, 2, 3],
]);

/** A shape of a few points, with the shapes that it changes into. */
function shape(
  points: readonly (readonly number[])[],
  targets?: readonly IAutoMovieMeshMorphTarget[],
): IAutoMovieMesh {
  return {
    positions: points.flat(), indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    ...(targets && { targets: [...targets] }),
  };
}

function hull(points: readonly (readonly number[])[]): IAutoMovieMesh {
  return buildConvexHull(points.map(([x, y, z]) => ({ x: x!, y: y!, z: z! })));
}

function rows(values: ArrayLike<number>): number[][] {
  return Array.from({ length: values.length / 3 }, (_, i) =>
    [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!]);
}

describe("prepareMeshSeat", (): void => {
  test("stands every point at its height over the first place met from ahead of the site", (): void => {
    const seat = prepareMeshSeat(ROOF);
    const mark: IAutoMovieMesh = shape([[0, 0, 0.1], [0.5, 1, 0], [-0.25, -1, 0.2]]);
    // The depth of the site does not matter, inside the surface or ahead of it.
    for (const z of [0.5, 40]) {
      const laid: IAutoMovieMesh = seat(mark, { position: { x: 0, y: 0, z }, rotation: STILL })!;
      assert.ok(nrows(rows(laid.positions), [[0, 0, 3.1], [0.5, 1, 2.5], [-0.25, -1, 2.95]], 1e-9), `${z}`);
      assert.equal(laid.normals, null);
      assert.deepEqual(laid.indices, mark.indices);
    }
  });

  test("lays on the front of two layers in either order of their triangles, up to its rim", (): void => {
    const inner: IAutoMovieMesh = { ...ROOF, positions: Array.from(ROOF.positions, (value) => value / 2) };
    const mark: IAutoMovieMesh = shape([[0, 0, 0], [1, 0, 0], [0, 2, 0]]);
    for (const [a, b] of [[ROOF, inner], [inner, ROOF]] as const) {
      const both: IAutoMovieMesh = {
        ...a, normals: null, positions: [...a.positions, ...b.positions],
        indices: [...a.indices!, ...Array.from(b.indices!, (index) => index + a.positions.length / 3)],
      };
      const laid: IAutoMovieMesh = prepareMeshSeat(both)(mark, { position: { x: 0, y: 0, z: 0 }, rotation: STILL })!;
      assert.ok(nrows(rows(laid.positions), [[0, 0, 3], [1, 0, 2], [0, 2, 3]], 1e-9), `${rows(laid.positions)}`);
    }
  });

  test("lays along the axes of a turned site", (): void => {
    const laid: IAutoMovieMesh = prepareMeshSeat(ROOF)(
      shape([[0, 0, 0], [0.5, 0, 0.1], [0, 1, 0]]),
      { position: { x: 0, y: 0.5, z: 1 }, rotation: TO_SIDE },
    )!;
    // The site looks along +X at the wall x = 1, and its own +X is the -Z of the house.
    assert.ok(nrows(rows(laid.positions), [[1, 0.5, 1], [1.1, 0.5, 0.5], [1, 1.5, 1]], 1e-9));
  });

  test("lays each target whole and keeps the points that a sparse one lists", (): void => {
    const all: IAutoMovieMeshMorphTarget = { name: "aside", positions: [0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 0], normals: null };
    const one: IAutoMovieMeshMorphTarget = { name: "tip", indices: [2], positions: [0, 1, 0.3], normals: null };
    const laid: IAutoMovieMesh = prepareMeshSeat(ROOF)(
      shape([[0, 0, 0], [0.25, 0, 0], [-0.5, 0, 0]], [all, one]),
      { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    )!;
    const [aside, tip] = laid.targets!;
    // Down the far slope for two points, up to the ridge for the one that came from the near slope.
    assert.ok(nrows(rows(aside!.positions), [[0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5]], 1e-9));
    assert.ok(nrows(rows(tip!.positions), [[0, 1, 0.3]], 1e-9));
    assert.deepEqual([tip!.name, tip!.indices], ["tip", [2]]);
  });

  test("draws a point beside the surface in toward the site, at rest and in a target", (): void => {
    const laid: IAutoMovieMesh = prepareMeshSeat(ROOF)(
      shape([[0, 0, 0], [3, 0, 0], [0, 0, 0]], [{ name: "off", indices: [2], positions: [-4, 4, 0], normals: null }]),
      { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    )!;
    const [, edge] = rows(laid.positions);
    assert.ok(edge![0]! <= 1 && 1 - edge![0]! < 3 / 65536, `${edge}`);
    const [off] = rows(laid.targets![0]!.positions);
    // Both ways shrink alike, so the point leaves the site in the direction that was asked.
    assert.ok(nrows([[off![0]!, off![1]!]], [[-1, 1]], 4 / 65536 + 1e-9), `${off}`);
  });

  test("has nothing to lay on where the site sees no surface, and refuses a skinned shape", (): void => {
    const seat = prepareMeshSeat(ROOF);
    const mark: IAutoMovieMesh = shape([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
    assert.equal(seat(mark, { position: { x: 5, y: 0, z: 0 }, rotation: STILL }), null);
    assert.ok(throwsError(() => seat(
      { ...mark, skin: { joints: [], indices: [], weights: [] } as unknown as NonNullable<IAutoMovieMesh["skin"]> },
      { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    ), "skin"));
  });

  test("precomputes surface bounds once so seating does not rescan surface positions per call", (): void => {
    let surfaceReads: number = 0;
    const trackedSurface: IAutoMovieMesh = {
      ...ROOF,
      positions: new Proxy(Array.from(ROOF.positions), {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++surfaceReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const seat = prepareMeshSeat(trackedSurface);
    surfaceReads = 0;
    const laid = seat(shape([[0, 0, 0], [3, 0, 0], [0, 0.5, 0]]), {
      position: { x: 0, y: 0, z: 0 },
      rotation: STILL,
    });
    assert.ok(laid !== null);
    assert.equal(surfaceReads, 0, `expected 0 surface.positions reads during seat(), got ${surfaceReads}`);
  });
});
