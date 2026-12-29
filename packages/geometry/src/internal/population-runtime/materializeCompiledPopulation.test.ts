import type {
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieWorldDesign,
  IAutoMovieWorldRoute,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { materializeCompiledPopulation } from "./materializeCompiledPopulation";
import { seatPlacePopulation } from "./seatPlacePopulation";

describe("materializeCompiledPopulation Q1 and Q2", (): void => {
  test("fills a scatter with apart and triangulates its outline once across admission, grounding, chunk summary, and hero slots", (): void => {
    const makeDesign = (seed: number): { readonly design: IAutoMoviePopulationDesign; readonly reads: () => number } => {
      let overReads: number = 0;
      const polygon: IAutoMoviePopulationLayoutScatter["over"] = {
        outline: [
          { x: -10, z: -10 },
          { x: 10, z: -10 },
          { x: 10, z: 10 },
          { x: -10, z: 10 },
        ],
      };
      const layout: IAutoMoviePopulationLayoutScatter = {
        kind: "scatter",
        apart: 1.5,
        get over() {
          ++overReads;
          return polygon;
        },
      };
      const design: IAutoMoviePopulationDesign = {
        id: `crowd-${seed}`,
        model: "box-model",
        count: 25,
        seed,
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        grounded: true,
        layout,
        heroes: [{ slot: 0, actor: "lead" }],
      };
      return { design, reads: () => overReads };
    };

    const surface: IAutoMovieWorldSurface = {
      id: "ground",
      walkable: true,
      polygon: [
        { x: -50, z: -50 },
        { x: 50, z: -50 },
        { x: 50, z: 50 },
        { x: -50, z: 50 },
      ],
      height: { kind: "plane", originHeight: 1.25, slopeX: 0.05, slopeZ: -0.02 },
    };

    const first = makeDesign(101);
    const compiled1 = materializeCompiledPopulation(
      { population: first.design, world: { surfaces: [surface], routes: [] } },
      () => {},
    );
    assert.equal(compiled1.count, 25);
    assert.equal(compiled1.ground.length, 1);
    assert.equal(compiled1.heroes.length, 1);
    // Pre-clone admission + single scatter fill + structuredClone reads layout.over at most twice (old code read it 3+ times pre-clone and re-filled 4 times total).
    assert.ok(
      first.reads() <= 2,
      `expected <= 2 layout.over reads (1 scatter fill + 1 clone), got ${first.reads()}`,
    );
    // Bit-identical check: independent slot position reader on compiled record matches hero placement exactly.
    const refPos = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(compiled1)(0);
    assert.deepEqual(compiled1.heroes[0]!.transform.translation, refPos);

    // Positive control: a second population with a different seed fills its own scatter fresh
    // and produces distinct hero placement.
    const second = makeDesign(202);
    const compiled2 = materializeCompiledPopulation(
      { population: second.design, world: { surfaces: [surface], routes: [] } },
      () => {},
    );
    assert.equal(compiled2.count, 25);
    assert.ok(second.reads() >= 1);
    assert.notDeepEqual(compiled1.heroes[0]!.transform.translation, compiled2.heroes[0]!.transform.translation);
  });

  test("keeps a grounded population beside the remaining contract", (): void => {
    // D5 (#8790): IAutoMovieWorldDesign keeps routes, surfaces and populations until D4
    // after removing landmarks, effectRecipes and effectZones.
    const surface: IAutoMovieWorldSurface = {
      id: "road-surface",
      walkable: true,
      polygon: [
        { x: -20, z: -20 },
        { x: 40, z: -20 },
        { x: 40, z: 20 },
        { x: -20, z: 20 },
      ],
      height: { kind: "plane", originHeight: 0.5, slopeX: 0.1, slopeZ: 0 },
    };
    const route: IAutoMovieWorldRoute = {
      id: "march-road",
      width: 4,
      waypoints: [
        { x: 0, z: 0 },
        { x: 10, z: 0 },
        { x: 20, z: 0 },
      ],
    };
    const population: IAutoMoviePopulationDesign = {
      id: "marchers",
      model: "walker",
      count: 6,
      seed: 7,
      anchor: { x: 0, y: 0.5, z: 0 },
      facingDeg: 0,
      grounded: true,
      layout: {
        kind: "path",
        along: { route: "march-road" },
        spacing: 2,
      },
      heroes: [{ slot: 0, actor: "lead" }, { slot: 5, actor: "tail" }],
    };
    const remainingWorld: IAutoMovieWorldDesign = {
      id: "remaining-world",
      units: "meter",
      surfaces: [surface],
      routes: [route],
      populations: [population],
    };
    const faults: unknown[] = [];
    const compiled = materializeCompiledPopulation(
      {
        population,
        projectionRadii: new Map([["walker", 0.4]]),
        world: {
          surfaces: remainingWorld.surfaces,
          routes: remainingWorld.routes,
        },
      },
      (fault) => { faults.push(fault); },
    );
    assert.deepEqual(faults, []);
    assert.equal(compiled.count, 6);
    assert.equal(compiled.ground.length, 1);
    assert.equal(compiled.heroes.length, 2);
    // Ground height y = 0.5 + 0.1 * x on the sloped plane for each route slot.
    const slot0 = compiled.heroes[0]!.transform.translation;
    const slot5 = compiled.heroes[1]!.transform.translation;
    assert.ok(Math.abs(slot0.y - (0.5 + 0.1 * slot0.x)) <= 1e-12);
    assert.ok(Math.abs(slot5.y - (0.5 + 0.1 * slot5.x)) <= 1e-12);
    assert.ok(slot5.x > slot0.x);
  });

  test("seats members at the sites of a place", () => {
    // 1. Place-bound grounding & lane parity (#8817): materializeCompiledPopulation reads
    //    `props.place.groundAt` and `props.place.ways` identically to legacy `world`.
    const slopeGround = (x: number, _z: number) => ({ y: 0.5 + 0.1 * x });
    const lanePop: IAutoMoviePopulationDesign = {
      id: "lane-crowd",
      model: "walker",
      count: 6,
      seed: 7,
      anchor: { x: 0, y: 0.5, z: 0 },
      facingDeg: 0,
      grounded: true,
      layout: { kind: "path", along: { route: "march-road" }, spacing: 2 },
      heroes: [{ slot: 0, actor: "lead" }, { slot: 5, actor: "tail" }],
      place: { environment: "plaza", lanes: [["march-road"]], ground: true },
    };
    const viaPlace = materializeCompiledPopulation({
      population: lanePop,
      projectionRadii: new Map([["walker", 0.4]]),
      place: {
        groundAt: slopeGround,
        ways: new Map([
          ["march-road", [{ x: 0, y: 0.5, z: 0 }, { x: 10, y: 1.5, z: 0 }, { x: 20, y: 2.5, z: 0 }]],
        ]),
      },
    });
    const h0 = viaPlace.heroes[0]!.transform.translation;
    const h5 = viaPlace.heroes[1]!.transform.translation;
    assert.ok(Math.abs(h0.y - (0.5 + 0.1 * h0.x)) <= 1e-12);
    assert.ok(Math.abs(h5.y - (0.5 + 0.1 * h5.x)) <= 1e-12);

    // 2. Numerical acceptance (#8817): cinema of 200 seats at 70% holds 140 people,
    //    with 2 timed hero seats reserved empty during [10, 20] while nobody else moves!
    const buildSeats = (skipRow: number | null) => {
      const sites = new Map<string, {
        readonly position: { readonly x: number; readonly y: number; readonly z: number };
        readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
      }>();
      const seatPaths: (readonly [string, ...string[]])[] = [];
      for (let row: number = 0; row < 20; ++row) {
        if (row === skipRow) continue;
        for (let col: number = 0; col < 10; ++col) {
          const p = [`row-${row}`, `seat-${col}`] as const;
          seatPaths.push(p);
          sites.set(p.join("/"), {
            position: { x: col * 0.8, y: row * 0.25, z: row * 1.1 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          });
        }
      }
      return { sites, seatPaths };
    };

    const fullCinema = buildSeats(null);
    const cinemaPop: IAutoMoviePopulationDesign = {
      id: "audience",
      model: "viewer",
      prototypes: [{ id: "vip", model: "vip-viewer", weight: 0.5 }],
      count: 200,
      seed: 42,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      variation: { scale: { min: 0.9, max: 1.1 }, palette: ["#ffffff"], traits: [] },
      layout: { kind: "grid", rows: 20, columns: 10, spacing: { x: 1, z: 1 } },
      heroes: [
        { slot: 5, actor: "protagonist", from: 10, to: 20 },
        { slot: 6, actor: "companion", from: 10, to: 20 },
      ],
      place: {
        environment: "cinema",
        region: ["auditorium"],
        sites: fullCinema.seatPaths,
        share: 0.7,
      },
    };
    const compiledCinema = materializeCompiledPopulation({
      population: cinemaPop,
      projectionRadii: new Map([["viewer", 0.4], ["vip-viewer", 0.4]]),
    });

    const atHeroInterval = seatPlacePopulation({
      population: cinemaPop,
      place: { sites: fullCinema.sites },
      prototypes: compiledCinema.prototypes,
      second: 15,
    });
    assert.equal(atHeroInterval.totalSelected, 140);
    assert.deepEqual(atHeroInterval.reservedHeroSlots, [5, 6]);
    assert.equal(atHeroInterval.members.length, 138);
    assert.equal(
      atHeroInterval.countedSets.reduce((sum, s) => sum + s.count, 0),
      138,
    );

    const outsideHeroInterval = seatPlacePopulation({
      population: cinemaPop,
      place: { sites: fullCinema.sites },
      prototypes: compiledCinema.prototypes,
      second: 25,
    });
    assert.equal(outsideHeroInterval.reservedHeroSlots.length, 0);
    assert.equal(outsideHeroInterval.members.length, 140);
    // Non-hero members keep bit-for-bit identical transforms and draws across the hero interval!
    const byKeyOutside = new Map(outsideHeroInterval.members.map((m) => [m.key, m]));
    for (const m of atHeroInterval.members) {
      assert.deepEqual(byKeyOutside.get(m.key), m);
    }

    // 3. Counterexample (#8817): removing one entire row (`row-3`) leaves the transform,
    //    prototype, and scale of EVERY surviving member bit-for-bit equal!
    const allPop: IAutoMoviePopulationDesign = {
      ...cinemaPop,
      heroes: [],
      place: { ...cinemaPop.place!, share: undefined, count: undefined } as IAutoMoviePopulationDesign["place"],
    };
    const allSeated = seatPlacePopulation({
      population: { ...allPop, count: 200 },
      place: { sites: fullCinema.sites },
      prototypes: compiledCinema.prototypes,
    });
    const withoutRow3 = buildSeats(3);
    const prunedSeated = seatPlacePopulation({
      population: { ...allPop, count: 190, place: { ...allPop.place!, sites: withoutRow3.seatPaths } },
      place: { sites: withoutRow3.sites },
      prototypes: compiledCinema.prototypes,
    });
    const fullByKey = new Map(allSeated.members.map((m) => [m.key, m]));
    assert.equal(prunedSeated.members.length, 190);
    for (const m of prunedSeated.members) {
      const orig = fullByKey.get(m.key)!;
      assert.deepEqual(m.frame, orig.frame);
      assert.equal(m.prototype, orig.prototype);
      assert.equal(m.scale, orig.scale);
      assert.equal(m.address, orig.address);
    }

    // 4. Second use: cordon opens a gap for an ambulance at gapInstant = 8, and shortfall is reported.
    const findings: unknown[] = [];
    const cordonBefore = seatPlacePopulation({
      population: { ...allPop, count: 200 },
      place: { sites: fullCinema.sites },
      prototypes: compiledCinema.prototypes,
      second: 4,
      boundaryGap: { atSecond: 8, center: { x: 4, y: 0, z: 5 }, radius: 2.5 },
    });
    const cordonOpen = seatPlacePopulation({
      population: { ...allPop, count: 200 },
      place: { sites: fullCinema.sites },
      prototypes: compiledCinema.prototypes,
      second: 8,
      boundaryGap: { atSecond: 8, center: { x: 4, y: 0, z: 5 }, radius: 2.5 },
      tell: (f) => findings.push(f),
    });
    assert.ok(cordonOpen.members.length < cordonBefore.members.length);
    assert.equal(findings.length, 1);

    // 5. Work bound (#8817): at N = 1,000 and 2N = 2,000 members, each prototype is prepared ONCE
    //    (counted via prototype radius lookup) with zero body solve.
    for (const memberCount of [1000, 2000]) {
      let prototypePrepReads: number = 0;
      const radii = new Map<string, number>([["viewer", 0.4], ["vip-viewer", 0.4]]);
      const countedRadii: ReadonlyMap<string, number> = {
        ...radii,
        size: radii.size,
        entries: () => radii.entries(),
        forEach: (cb) => radii.forEach(cb),
        keys: () => radii.keys(),
        values: () => radii.values(),
        [Symbol.iterator]: () => radii[Symbol.iterator](),
        has: (k) => radii.has(k),
        get: (k) => {
          ++prototypePrepReads;
          return radii.get(k);
        },
      };
      const big = materializeCompiledPopulation({
        population: {
          ...cinemaPop,
          count: memberCount,
          heroes: [],
          layout: { kind: "grid", rows: 50, columns: memberCount / 50, spacing: { x: 1, z: 1 } },
        },
        projectionRadii: countedRadii,
      });
      assert.equal(big.count, memberCount);
      assert.equal(prototypePrepReads, 2);
      // Negative control: preparing per member would take memberCount reads >> 2.
      assert.ok(memberCount > prototypePrepReads);
    }
  });
});
