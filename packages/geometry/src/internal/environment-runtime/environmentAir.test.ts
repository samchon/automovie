import type { IAutoMovieMedium } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { digestTestContent } from "../test/model/digestTestContent";
import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { prepareEnvironmentAir } from "./prepareEnvironmentAir";

const HAZE: IAutoMovieMedium = {
  scattering: 0.06,
  absorption: 0.04,
  anisotropy: 0.2,
};

const SMOKE: IAutoMovieMedium = {
  scattering: 0.15,
  absorption: 0.05,
  anisotropy: 0.4,
};

const RAIN = {
  density: 0.02,
  sizeMeters: 0.002,
  speedMetersPerSecond: 7,
} as const;

describe("environmentAir", () => {
  it("splits one line of sight into its media", () => {
    // 1. Real environmentLayout path: 10 m hazy room beside 5 m clear corridor ->
    //    transmittance = exp(-10 * (0.06 + 0.04)) = exp(-1) = 0.36787944...
    const layout = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "complex",
          entries: [
            {
              type: "place",
              id: "haze-room",
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 6 },
                  height: 3,
                },
                air: { medium: HAZE, portalReach: 1.5, covered: true },
              },
            },
            {
              type: "place",
              id: "corridor",
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 10, z: 0, width: 5, depth: 6 },
                  height: 3,
                  openTop: true,
                },
                air: { medium: null, covered: false, precipitation: RAIN },
              },
            },
          ],
        },
      },
      digestTestContent,
      (f) => assert.fail(f),
    );

    const closedPortal = {
      id: "complex/haze-room/door",
      spaceId: "complex/haze-room",
      kind: "opening" as const,
      frame: environmentFrame({ x: 10, y: 1.5, z: 3 }),
      width: 1,
      height: 2,
      open: false,
    };
    const airClosed = prepareEnvironmentAir({
      regions: layout.regions ?? [],
      portals: [closedPortal],
      ambientPrecipitation: RAIN,
    });

    // Line of sight from x=0 to x=15 at y=1.5, z=3: 10 m haze + 5 m clear air -> exp(-1).
    const ray = airClosed.intervalsAlongRay({ x: 0, y: 1.5, z: 3 }, { x: 15, y: 1.5, z: 3 });
    assert.equal(ray.intervals.length, 2);
    assert.ok(Math.abs(ray.intervals[0]!.end - 10) < 1e-9);
    assert.deepEqual(ray.intervals[0]!.medium, HAZE);
    assert.equal(ray.intervals[1]!.medium, null);
    assert.ok(Math.abs(ray.transmittance - expBinary64(-1)) < 1e-9);
    assert.ok(Math.abs(ray.transmittance - 0.36787944) < 1e-6);

    // Counterexample: closed opaque door adds ZERO haze in front of door (corridor stays clear, transmittance = 1).
    const corridorRay = airClosed.intervalsAlongRay({ x: 10.5, y: 1.5, z: 0.5 }, { x: 10.5, y: 1.5, z: 5.5 });
    assert.equal(corridorRay.transmittance, 1);

    // Open portal spills haze outside the wall up to portalReach (1.5 m), not beyond.
    const airOpen = prepareEnvironmentAir({
      regions: layout.regions ?? [],
      portals: [{ ...closedPortal, open: true }],
      ambientPrecipitation: RAIN,
    });
    assert.deepEqual(airOpen.mediumAt({ x: 11.0, y: 1.5, z: 3 }).medium, HAZE);
    assert.equal(airOpen.mediumAt({ x: 13.0, y: 1.5, z: 3 }).medium, null);

    // Covered region keeps rain out; uncovered region receives rain.
    assert.equal(airClosed.precipitationAt({ x: 5, y: 1.5, z: 3 }), null);
    assert.deepEqual(airClosed.precipitationAt({ x: 12, y: 1.5, z: 3 }), RAIN);

    // Second use: smoke layer under ceiling (y in [2, 3]) leaves lower corridor ray at y=1.5 with transmittance 1.
    const smokeCeiling = buildEnclosedRegion({
      spaceId: "smoke-layer",
      path: ["smoke-layer"],
      declarationIndex: 0,
      spec: {
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 8, depth: 4 }, base: 2, height: 1 },
        air: { medium: SMOKE },
      },
    }).record;
    const airSmoke = prepareEnvironmentAir({ regions: [smokeCeiling] });
    assert.equal(airSmoke.intervalsAlongRay({ x: 0, y: 1.5, z: 2 }, { x: 8, y: 1.5, z: 2 }).transmittance, 1);
    assert.ok(airSmoke.intervalsAlongRay({ x: 0, y: 2.5, z: 2 }, { x: 8, y: 2.5, z: 2 }).transmittance < 0.3);

    // Work bound (#8831): regions visited for one line do NOT grow when N distant regions become 2N.
    const visitedCounts: number[] = [];
    for (const distantCount of [20, 40]) {
      const regions = [
        buildEnclosedRegion({
          spaceId: "near",
          path: ["near"],
          declarationIndex: 0,
          spec: {
            extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 6 }, height: 3 },
            air: { medium: HAZE },
          },
        }).record,
      ];
      for (let i: number = 0; i < distantCount; ++i) {
        regions.push(
          buildEnclosedRegion({
            spaceId: `far-${i}`,
            path: [`far-${i}`],
            declarationIndex: i + 1,
            spec: {
              extrude: {
                outline: { type: "rectangle", x: 100 + i * 10, z: 100, width: 4, depth: 4 },
                height: 3,
              },
              air: { medium: HAZE },
            },
          }).record,
        );
      }
      const query = prepareEnvironmentAir({ regions });
      const ans = query.intervalsAlongRay({ x: 0, y: 1.5, z: 3 }, { x: 15, y: 1.5, z: 3 });
      visitedCounts.push(ans.regionsVisited);
      // Negative control: scanning all regions grows linearly with distantCount.
      assert.ok(regions.length > ans.regionsVisited);
    }
    assert.equal(visitedCounts[0], 1);
    assert.equal(visitedCounts[1], 1);
  });

  it("answers a clear room inside haze", () => {
    // 1. 5 m clear room (`inside: ["hall"]`, `medium: null`) inside 15 m hazy hall ->
    //    line across [0, 15] passes 5 m haze + 5 m clear + 5 m haze = 10 m haze -> exp(-1) = 0.3679!
    const layout = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "vault",
          entries: [
            {
              type: "place",
              id: "hall",
              content: {
                type: "enclosed",
                extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 15, depth: 10 }, height: 4 },
                air: { medium: HAZE },
              },
            },
            {
              type: "place",
              id: "clear-room",
              content: {
                type: "enclosed",
                inside: ["hall"],
                extrude: { outline: { type: "rectangle", x: 5, z: 2, width: 5, depth: 6 }, height: 3 },
                air: { medium: null },
              },
            },
            {
              type: "place",
              id: "inherited-room",
              content: {
                type: "enclosed",
                inside: ["hall"],
                extrude: { outline: { type: "rectangle", x: 11, z: 7, width: 3, depth: 2 }, height: 3 },
              },
            },
          ],
        },
      },
      digestTestContent,
      (f) => assert.fail(f),
    );
    const air = prepareEnvironmentAir({ regions: layout.regions ?? [] });

    // Point inside clear-room answers null (not hall haze); inherited-room inherits hall haze!
    assert.equal(air.mediumAt({ x: 7.5, y: 1.5, z: 5 }).medium, null);
    assert.deepEqual(air.mediumAt({ x: 12.5, y: 1.5, z: 8 }).medium, HAZE);

    // Line x=0..15 at y=1.5, z=5 passes 5 m haze + 5 m clear + 5 m haze = 10 m haze -> exp(-1).
    const ray = air.intervalsAlongRay({ x: 0, y: 1.5, z: 5 }, { x: 15, y: 1.5, z: 5 });
    assert.equal(ray.intervals.length, 3);
    assert.deepEqual(ray.intervals[0]!.medium, HAZE);
    assert.equal(ray.intervals[1]!.medium, null);
    assert.deepEqual(ray.intervals[2]!.medium, HAZE);
    assert.ok(Math.abs(ray.transmittance - expBinary64(-1)) < 1e-9);

    // 2. Two overlapping regions WITHOUT `inside`: earliest declared region wins + #8812 overlap finding!
    const overlapFaults: { readonly message: string }[] = [];
    const overlapLayout = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "clash",
          entries: [
            {
              type: "place",
              id: "first",
              content: {
                type: "enclosed",
                extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 6 }, height: 3 },
                air: { medium: HAZE },
              },
            },
            {
              type: "place",
              id: "second",
              content: {
                type: "enclosed",
                extrude: { outline: { type: "rectangle", x: 3, z: 0, width: 6, depth: 6 }, height: 3 },
                air: { medium: SMOKE },
              },
            },
          ],
        },
      },
      digestTestContent,
      (f) => overlapFaults.push(f),
    );
    assert.ok(overlapFaults.length >= 1, "undeclared overlap must emit #8812 overlap finding");
    const airOverlap = prepareEnvironmentAir({ regions: overlapLayout.regions ?? [] });
    assert.equal(airOverlap.mediumAt({ x: 4.5, y: 1.5, z: 3 }).spaceId, "clash/first");
    assert.deepEqual(airOverlap.mediumAt({ x: 4.5, y: 1.5, z: 3 }).medium, HAZE);
  });
});

it("integrates extinction with height", () => {
  const region = buildEnclosedRegion({
    spaceId: "fog", path: ["fog"], declarationIndex: 0,
    spec: {
      extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 2 }, height: 4 },
      air: { medium: { ...HAZE, layer: { baseHeight: 0, scaleHeight: 0.5 } } },
    },
  }).record;
  const air = prepareEnvironmentAir({ regions: [region] });
  const p = (x: number, y: number) => ({ x, y, z: 1 });
  const ray = (a: ReturnType<typeof p>, b: ReturnType<typeof p>) => air.intervalsAlongRay(a,b).transmittance;
  assert.ok(Math.abs(ray(p(-2,1), p(12,1)) - expBinary64(-expBinary64(-2))) < 1e-13);
  const expected = expBinary64(-0.1 * Math.sqrt(101) * (1 - expBinary64(-2)) / 2);
  assert.ok(Math.abs(ray(p(0,0), p(10,1)) - expected) < 1e-13);
  assert.ok(Math.abs(ray(p(10,1), p(0,0)) - expected) < 1e-13);
  assert.ok(Math.abs(ray(p(0,0), p(5,0.5)) * ray(p(5,0.5), p(10,1)) - expected) < 1e-13);
});

it("rejects a cyclic room parent before air selection", () => {
  const make = (id: string, index: number, parent?: string) => buildEnclosedRegion({
    spaceId: id, path: ["wing", id], declarationIndex: index,
    spec: {
      inside: parent ? ["wing", parent] : undefined,
      extrude: index === 0
        ? { outline: { type: "rectangle", x: 0, z: 0, width: 8, depth: 8 }, height: 4 }
        : { outline: { type: "rectangle", x: 2, z: 2, width: 2, depth: 2 }, height: 3 },
      air: { medium: index === 0 ? HAZE : null },
    },
  }).record;
  for (const cycle of [false, true, false]) {
    const regions = [make("A",0,cycle ? "B" : undefined), make("B",1,"A")];
    const rooms = regions.map((r) => ({ ...r, faces: r.faces.map((f) => ({...f, openings: []})) }));
    const air = prepareEnvironmentAir({ regions });
    const overlap = checkRegionOverlaps(regions);
    const point = { x: 3, y: 1, z: 3 };
    const expected = cycle ? "A" : "B";
    assert.equal(AutoMovieGeometryEnvironment.roomOfPoint(rooms, point)?.spaceId, expected);
    assert.equal(AutoMovieGeometryEnvironment.prepareRoomLocator(rooms).at(point)?.spaceId, expected);
    assert.equal(air.mediumAt(point).spaceId, expected);
    assert.deepEqual(air.mediumAt(point).medium, cycle ? HAZE : null);
    assert.deepEqual(air.mediumAt({ x: 1, y: 1, z: 1 }).medium, HAZE);
    assert.equal(overlap.overlaps.length, cycle ? 1 : 0);
    assert.deepEqual(air.faults.map((f) => f.segments), cycle
      ? ["A","B"].map((id) => ["entries","wing",id,"content","inside"]) : []);
    assert.deepEqual(overlap.faults.slice(0,air.faults.length).map((f) => f.message), air.faults.map((f) => f.message));
  }
  for (const parent of ["A","missing"]) {
    const regions = [make("A",0,parent)];
    assert.equal(checkRegionOverlaps(regions).faults.length, 1);
    assert.equal(prepareEnvironmentAir({ regions }).faults.length, 1);
  }
});
