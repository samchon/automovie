import type {
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceLocation,
  IAutoMovieSurfaceNetwork,
  IAutoMovieSurfaceNetworkCoonsPatch,
  IAutoMovieSurfaceNetworkSweepPatch,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateSurfaceVertices } from "./locateSurfaceVertices";

/** A sweep patch over torso u 0.2 to 0.8, v 0 to 0.5, and a Coons cap. */
function network(names: [string, string] = ["body", "cap"]): IAutoMovieSurfaceNetwork {
  const value: Pick<IAutoMovieSurfaceNetwork, "sweeps" | "patches"> = {
    sweeps: {},
    patches: [
      {
        type: "sweep",
        name: names[0],
        sweep: "torso",
        u: { start: 0.2, end: 0.8 },
        v: { start: 0, end: 0.5 },
      } as IAutoMovieSurfaceNetworkSweepPatch,
      { type: "coons", name: names[1] } as IAutoMovieSurfaceNetworkCoonsPatch,
    ],
  };
  return value as IAutoMovieSurfaceNetwork;
}

/** Face 0 covers the body's chart s 0 to 0.5; face 1 the whole cap. */
function cage(): IAutoMovieSurfaceCage {
  const value: Pick<IAutoMovieSurfaceCage, "cage" | "corners" | "patches"> = {
    cage: { positions: [], faces: [[0, 1, 2, 3], [0, 1, 2, 3]], uvs: [], uvFaces: [] },
    corners: [
      [
        { patch: 0, s: 0, t: 0 },
        { patch: 0, s: 0.5, t: 0 },
        { patch: 0, s: 0.5, t: 1 },
        { patch: 0, s: 0, t: 1 },
      ],
      [
        { patch: 1, s: 0, t: 0 },
        { patch: 1, s: 1, t: 0 },
        { patch: 1, s: 1, t: 1 },
        { patch: 1, s: 0, t: 1 },
      ],
    ],
    patches: [
      { name: "body", columns: 1, rows: 1, grid: true, faces: [0] },
      { name: "cap", columns: 1, rows: 1, grid: true, faces: [1] },
    ],
  };
  return value as IAutoMovieSurfaceCage;
}

describe("locateSurfaceVertices", () => {
  test("blends each face's chart corners and maps sweep patches to sweep coordinates", () => {
    const located: IAutoMovieSurfaceLocation[] = locateSurfaceVertices({
      network: network(),
      cage: cage(),
      parameters: [
        { face: 0, corner: null, u: 0.5, v: 0.5 },
        { face: 1, corner: null, u: 0.25, v: 1 },
      ],
    });
    // Chart (s, t) = (0.25, 0.5): sweep u = 0.2 + 0.5 * 0.6, v = 0.25 * 0.5.
    assert.equal(located.length, 2);
    assert.deepEqual(located[0]!.coordinate, { patch: 0, s: 0.25, t: 0.5 });
    assert.equal(located[0]!.name, "body");
    assert.equal(located[0]!.sweep!.name, "torso");
    assert.ok(Math.abs(located[0]!.sweep!.u - 0.5) <= 1e-15);
    assert.equal(located[0]!.sweep!.v, 0.125);
    assert.deepEqual(located[1], {
      coordinate: { patch: 1, s: 0.25, t: 1 },
      name: "cap",
      sweep: null,
    });
    assert.deepEqual(
      locateSurfaceVertices({ network: network(), cage: cage(), parameters: [] }),
      [],
    );
  });

  test("refuses another network's cage, a corner address and off-face coordinates", () => {
    assert.throws(
      () =>
        locateSurfaceVertices({
          network: network(["body", "lid"]),
          cage: cage(),
          parameters: [],
        }),
      /^Error: the cage was not sampled from this network$/,
    );
    assert.throws(
      () =>
        locateSurfaceVertices({
          network: network(),
          cage: cage(),
          parameters: [{ face: 0, corner: 2, u: 0, v: 0 }],
        }),
      /^Error: vertex 0 lies on face 0, which is not a quad$/,
    );
    assert.throws(
      () =>
        locateSurfaceVertices({
          network: network(),
          cage: cage(),
          parameters: [
            { face: 0, corner: null, u: 0, v: 0 },
            { face: 1, corner: null, u: 1.5, v: 0 },
          ],
        }),
      /^Error: vertex 1 has face coordinates outside 0 to 1$/,
    );
  });
});
