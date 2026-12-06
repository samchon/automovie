import type { IAutoMovieSolidBody, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidBodyCreate } from "./solidBodyCreate";

const PLANE: IAutoMovieSolidSurface = {
  name: "plane",
  orientation: 1,
  jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
    p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
  }),
};

describe("solidBodyCreate", (): void => {
  test("gives each face an empty cycle list and the body an empty mesh", (): void => {
    const input: IAutoMovieSolidBody.IFaceInput = { surface: PLANE, stations: [0, 1], phases: [0, 0.5, 1] };
    const body: IAutoMovieSolidBody.IBody = solidBodyCreate("box", [input]);
    assert.equal(body.name, "box");
    assert.equal(body.faces.length, 1);
    assert.equal(body.faces[0]!.surface, PLANE);
    assert.equal(body.faces[0]!.stations, input.stations);
    assert.deepEqual(body.faces[0]!.cycles, []);
    assert.equal("cycles" in input, false);
    assert.deepEqual(body.mesh.positions, []);
    assert.deepEqual(body.mesh.indices, []);
    assert.deepEqual(body.blends, []);
  });
});
