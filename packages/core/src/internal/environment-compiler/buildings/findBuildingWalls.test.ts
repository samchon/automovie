import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieEnvironmentOutline } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { findBuildingWalls } from "./findBuildingWalls";
import { planBuildingStorey } from "./planBuildingStorey";

describe("findBuildingWalls", (): void => {
  it("binds a reference to its edge and refuses non-finite edge coordinates", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const plan = planBuildingStorey(
      level(),
      "levels.ground",
      { wallThickness: 0.2, finish: { color: "#808080" } },
      (finding) => findings.push(finding),
    );
    assert.ok(plan !== null);
    assert.equal(findings.length, 0);
    assert.deepEqual(
      findBuildingWalls(
        plan,
        {
          from: "a",
          to: null,
          edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
        },
        "opening.wall",
        (finding) => findings.push(finding),
      ),
      [plan.walls.findIndex(({ left, right, from, to }) =>
        left === "a" &&
        right === null &&
        plan.points[from]!.y === 0 &&
        plan.points[to]!.y === 0,
      )],
    );
    assert.equal(findings.length, 0);
    assert.deepEqual(
      findBuildingWalls(
        plan,
        {
          from: "a",
          to: null,
          edge: {
            from: { x: Number.NaN, z: 0 },
            to: { x: 4, z: Number.POSITIVE_INFINITY },
          },
        },
        "opening.wall",
        (finding) => findings.push(finding),
      ),
      [],
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      ["opening.wall.edge.from.x", "opening.wall.edge.to.z"],
    );
  });
});

function level(): {
  id: string;
  height: number;
  rooms: { id: string; outline: IAutoMovieEnvironmentOutline }[];
} {
  return {
    id: "ground",
    height: 2.5,
    rooms: [
      {
        id: "a",
        outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 },
      },
    ],
  };
}
