import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentWall,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import { pointInPlanarRing } from "../../planar-intersection/pointInPlanarRing";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import { dressBuildingWalls } from "./dressBuildingWalls";
import { joinBuildingWalls } from "./joinBuildingWalls";
import { layBuildingRoom } from "./layBuildingRoom";
import { planBuildingStorey } from "./planBuildingStorey";

describe("joinBuildingWalls", (): void => {
  it("tiles two rooms that share a wall", (): void => {
    const { plan } = tile({ a: rectangle(0, 0, 4, 3), b: rectangle(4, 0, 2, 3) });
    assert.equal(plan.walls.length, 7);
    assert.equal(
      plan.walls.filter(({ left, right }) => left !== null && right !== null)
        .length,
      1,
    );
  });

  it("tiles walls of unequal thickness that meet in a T", (): void => {
    tile(
      {
        a: rectangle(0, 0, 6, 3),
        b: rectangle(0, 3, 2.5, 4),
        c: rectangle(2.5, 3, 3.5, 4),
      },
      [
        { from: "a", to: "b", thickness: 0.3 },
        { from: "b", to: "c", thickness: 0.1 },
        { from: "a", to: null, thickness: 0.4 },
      ],
    );
  });

  it("sorts equal-angle walls by key when pairing their mitres", (): void => {
    const plan: IBuildingStoreyPlan = {
      points: [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 2, y: 0 },
        { x: 0, y: 4 },
      ],
      walls: [
        {
          key: "0,0:4,0",
          from: 0,
          to: 1,
          left: null,
          right: "long",
          thickness: 0.4,
          finish: { color: "#808080" },
        },
        {
          key: "0,0:2,0",
          from: 0,
          to: 2,
          left: null,
          right: "short",
          thickness: 0.1,
          finish: { color: "#808080" },
        },
        {
          key: "0,0:0,4",
          from: 0,
          to: 3,
          left: null,
          right: "up",
          thickness: 0.2,
          finish: { color: "#808080" },
        },
      ],
      rooms: [],
    };
    const findings: IEnvironmentFinding[] = [];
    const faces = joinBuildingWalls(plan, "ground", (finding) =>
      findings.push(finding),
    );
    assert.deepEqual(findings, []);
    assert.ok(faces !== null);
    // The short wall precedes the long one, so the long one meets the upward
    // wall with its own thickness and the short one meets it with its own.
    assert.ok(nclose(faces[0]!.left.from.x, 0.1));
    assert.ok(nclose(faces[0]!.left.from.y, 0.2));
    assert.ok(nclose(faces[1]!.right.from.x, -0.1));
    assert.ok(nclose(faces[1]!.right.from.y, -0.05));
  });

  it("tiles an oblique corner", (): void => {
    tile({
      a: {
        type: "polygon",
        vertices: [
          { x: 0, z: 0 },
          { x: 5, z: 0 },
          { x: 7, z: 3 },
          { x: 1, z: 4 },
        ],
      },
      b: {
        type: "polygon",
        vertices: [
          { x: 5, z: 0 },
          { x: 9, z: 0 },
          { x: 7, z: 3 },
        ],
      },
    });
  });

  it("tiles a room about a courtyard", (): void => {
    const { plan } = tile({
      a: {
        type: "polygon",
        vertices: [
          { x: 0, z: 0 },
          { x: 6, z: 0 },
          { x: 6, z: 6 },
          { x: 0, z: 6 },
        ],
        holes: [
          [
            { x: 2, z: 2 },
            { x: 4, z: 2 },
            { x: 4, z: 4 },
            { x: 2, z: 4 },
          ],
        ],
      },
    });
    assert.equal(plan.walls.length, 8);
  });

  it("shares a wall across the rounding of a sum", (): void => {
    const { plan } = tile({
      a: rectangle(0.1, 0, 0.2 + 2, 3),
      b: rectangle(2.3, 0, 2, 3),
    });
    assert.notEqual(0.1 + (0.2 + 2), 2.3);
    assert.equal(plan.walls.length, 7);
  });

  it("refuses a wall that its corners use up", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const plan = storey(
      {
        a: {
          type: "polygon",
          vertices: [
            { x: 0, z: 0 },
            { x: 5, z: 0 },
            { x: 5, z: 1 },
            { x: 4, z: 1 },
            { x: 4, z: 1.125 },
            { x: 5, z: 1.125 },
            { x: 5, z: 4 },
            { x: 0, z: 4 },
          ],
        },
      },
      findings,
    );
    assert.equal(joinBuildingWalls(plan, "ground", (f) => findings.push(f)), null);
    assert.deepEqual(
      findings.map(({ value }) => value),
      [0.125],
    );
  });

  it("refuses walls that overlap away from their corners", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const plan = storey(
      { a: rectangle(0, 0, 4, 3), b: rectangle(4.125, 0, 4, 3) },
      findings,
    );
    assert.equal(joinBuildingWalls(plan, "ground", (f) => findings.push(f)), null);
    assert.ok(
      findings.some(
        ({ value }) => String(value) === "4,0:4,3,4.125,0:4.125,3",
      ),
    );
  });

  it("refuses a corner sharper than the mitre limit with its distance", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const plan = storey(
      {
        a: {
          type: "polygon",
          vertices: [
            { x: 0, z: 0 },
            { x: 20, z: 0 },
            { x: 20, z: 0.5 },
          ],
        },
      },
      findings,
    );
    assert.equal(
      joinBuildingWalls(plan, "ground", (finding) => findings.push(finding)),
      null,
    );
    assert.ok(findings.length > 0);
    for (const finding of findings) {
      assert.match(finding.reason, /meet at so sharp an angle/);
      assert.ok((finding.value as number) > 1);
    }
  });

  it("refuses rooms that cross or enclose each other", (): void => {
    for (const b of [rectangle(2, 1, 4, 1), rectangle(1, 1, 1, 1), rectangle(2, 0, 4, 3)]) {
      const findings: IEnvironmentFinding[] = [];
      planBuildingStorey(
        level({ a: rectangle(0, 0, 4, 3), b }),
        "ground",
        BUILDING,
        (finding) => findings.push(finding),
      );
      assert.equal(findings.length, 1);
      assert.match(findings[0]!.reason, /"a" and "b"/);
    }
  });
});

const BUILDING = { wallThickness: 0.2, finish: { color: "#808080" } };

/** Check that walls and free floors cover the slabs once, and give the plan. */
function tile(
  rooms: Record<string, IAutoMovieEnvironmentOutline>,
  walls: readonly IAutoMovieEnvironmentWall[] = [],
): { plan: IBuildingStoreyPlan } {
  const findings: IEnvironmentFinding[] = [];
  const report = (finding: IEnvironmentFinding): void => {
    findings.push(finding);
  };
  const plan = dressBuildingWalls(storey(rooms, findings), walls, "walls", report);
  const faces = joinBuildingWalls(plan, "ground", report);
  assert.deepEqual(findings, []);
  const solids: IAutoMoviePlanarPoint[][] = plan.walls.map((wall, at) => {
    const { left, right } = faces![at]!;
    return [
      plan.points[wall.from]!,
      right.from,
      right.to,
      plan.points[wall.to]!,
      left.to,
      left.from,
    ];
  });
  const floors = plan.rooms.map((room) => layBuildingRoom(plan, faces!, room));
  const slabs = floors.map(({ slab }) => slab);
  const free = floors.map(({ sides }) =>
    sides.map((ring) => ring.map(({ from }) => from)),
  );
  const area = (rings: readonly (readonly IAutoMoviePlanarPoint[])[]): number =>
    rings.reduce((sum, ring) => sum + measurePlanarArea(ring), 0);
  assert.ok(nclose(area(slabs.flat()), area(free.flat()) + area(solids), 1e-9));
  // Points off every line stated above lie in one slab and one of the others.
  for (let x: number = -0.5; x < 10; x += 0.0737)
    for (let y: number = -0.5; y < 8; y += 0.0691) {
      const holds = (rings: readonly (readonly IAutoMoviePlanarPoint[])[]): boolean =>
        rings.filter((ring) => pointInPlanarRing({ x, y }, ring)).length % 2 === 1;
      const covered: number = slabs.filter(holds).length;
      assert.ok(covered <= 1);
      assert.equal(
        free.filter(holds).length + solids.filter((ring) => holds([ring])).length,
        covered,
      );
    }
  return { plan };
}

function storey(
  rooms: Record<string, IAutoMovieEnvironmentOutline>,
  findings: IEnvironmentFinding[],
): IBuildingStoreyPlan {
  const plan = planBuildingStorey(level(rooms), "ground", BUILDING, (finding) =>
    findings.push(finding),
  );
  assert.deepEqual(findings, []);
  return plan!;
}

function level(rooms: Record<string, IAutoMovieEnvironmentOutline>) {
  return {
    id: "ground",
    height: 2.5,
    rooms: Object.entries(rooms).map(([id, outline]) => ({ id, outline })),
  };
}

function rectangle(
  x: number,
  z: number,
  width: number,
  depth: number,
): IAutoMovieEnvironmentOutline {
  return { type: "rectangle", x, z, width, depth };
}
