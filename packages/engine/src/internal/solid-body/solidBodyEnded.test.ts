import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidBody } from "@automovie/interface";

import { solidBodyEnded } from "./solidBodyEnded";

describe("solidBodyEnded", () => {
  test("marks only the end bounded by an existing trim cycle, without reading the surface", () => {
    const body: IAutoMovieSolidBody.IBody = {
      name: "one prepared face",
      faces: [{
        surface: {
          name: "unread surface",
          orientation: 1,
          jet: () => assert.fail("cycle ownership should not evaluate surface geometry"),
        },
        stations: [0, 1],
        phases: [0, 1],
        cycles: [{ kind: "start", vertices: [], chart: [], neighbours: [] }],
      }],
      mesh: { positions: [], indices: [], coordinates: [], owners: [] },
      blends: [],
    };
    assert.equal(solidBodyEnded(body, 0, "start"), true);
    assert.equal(solidBodyEnded(body, 0, "end"), false);
  });
});
