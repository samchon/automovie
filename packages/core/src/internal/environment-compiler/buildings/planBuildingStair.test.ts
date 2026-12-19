import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentStair,
} from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { planBuildingStair } from "./planBuildingStair";

describe("planBuildingStair", (): void => {
  it("refuses non-finite run coordinates and heading", (): void => {
    const going: IAutoMovieEnvironmentStair = {
      id: "stair",
      from: { level: "ground", room: "a" },
      to: { level: "upper", room: "a" },
      run: {
        type: "going",
        from: { x: Number.NaN, z: Number.POSITIVE_INFINITY },
        heading: Number.NEGATIVE_INFINITY,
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
        going,
        "stairs.stair",
        (finding) => findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      [
        "stairs.stair.run.from.x",
        "stairs.stair.run.from.z",
        "stairs.stair.run.heading",
      ],
    );
  });

  it("refuses non-finite endpoints of a run between points", (): void => {
    const between: IAutoMovieEnvironmentStair = {
      id: "stair",
      from: { level: "ground", room: "a" },
      to: { level: "upper", room: "a" },
      run: {
        type: "between",
        from: { x: 1, z: Number.NaN },
        to: { x: Number.POSITIVE_INFINITY, z: 0.5 },
      },
      width: 0.8,
      steps: { count: 14 },
    };
    const findings: IEnvironmentFinding[] = [];
    assert.equal(
      planBuildingStair(
        BUILDING,
        [0, 2.7],
        between,
        "stairs.stair",
        (finding) => findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      ["stairs.stair.run.from.z", "stairs.stair.run.to.x"],
    );
  });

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

  it("refuses a flight run whose type is unknown", (): void => {
    const stair: IAutoMovieEnvironmentStair = {
      id: "stair",
      from: { level: "ground", room: "a" },
      to: { level: "upper", room: "a" },
      run: {
        type: "diagonal",
        from: { x: 1, z: 0.5 },
      } as unknown as IAutoMovieEnvironmentStair["run"],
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
      findings.map(({ axis, value }) => [axis, value]),
      [["stairs.stair.run.type", "diagonal"]],
    );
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
