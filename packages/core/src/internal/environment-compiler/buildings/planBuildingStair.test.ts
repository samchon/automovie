import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentStair,
} from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { planBuildingStair } from "./planBuildingStair";

describe("planBuildingStair", (): void => {
  it("refuses a flight whose storey or room is missing", (): void => {
    const stair: IAutoMovieEnvironmentStair = {
      id: "stair",
      from: { level: "attic", room: "a" },
      to: { level: "ground", room: "cellar" },
      run: {
        type: "going",
        from: { x: 1, z: 0.5 },
        heading: 90,
        going: 0.17,
      },
      width: 0.8,
      steps: { count: 14 },
    };
    const findings: IEnvironmentFinding[] = [];
    assert.equal(
      planBuildingStair(
        BUILDING,
        [0, 2.7],
        stair,
        "stairs.stair",
        (finding) => findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      ["stairs.stair.from", "stairs.stair.to"],
    );
    assert.match(findings[0]!.reason, /no storey "attic"/);
    assert.match(findings[1]!.reason, /storey "ground" has no room "cellar"/);
  });
});

const BUILDING: IAutoMovieEnvironmentBuilding = {
  type: "building",
  wallThickness: 0.2,
  slabThickness: 0.1,
  finish: { color: "#c0c0c0" },
  levels: [
    {
      id: "ground",
      height: 2.5,
      rooms: [
        { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 } },
      ],
    },
    {
      id: "upper",
      height: 2.4,
      rooms: [
        { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 3 } },
      ],
    },
  ],
};
