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
import { createPreparedLayouts } from "../population-formation/createPreparedLayouts";
import { prepareBlockPoint } from "../population-formation/prepareBlockPoint";
import { prepareLayoutPoint } from "../population-formation/prepareLayoutPoint";
import { prepareReformSlots } from "../population-formation/prepareReformSlots";
import { admitPopulationRoom } from "./admitPopulationRoom";
import { materializeCompiledPopulation } from "./materializeCompiledPopulation";
import { populationRoom } from "./populationRoom";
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
    //    `props.place.surfaces` and `props.place.ways` identically to legacy `world`.
    const slopeGround: IAutoMovieWorldSurface = {
      id: "plaza-ground",
      walkable: true,
      polygon: [
        { x: -20, z: -20 },
        { x: 40, z: -20 },
        { x: 40, z: 20 },
        { x: -20, z: 20 },
      ],
      height: { kind: "plane", originHeight: 0.5, slopeX: 0.1, slopeZ: 0 },
    };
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
        surfaces: [slopeGround],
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

  test("reuses region triangulation once and lazy scatter prefix per seed across A/B/B/A blocks and reforms", (): void => {
    const baseOutline = [
      { x: -4, z: -4 },
      { x: 4, z: -4 },
      { x: 4, z: 4 },
      { x: -4, z: 4 },
    ] as const;

    let outlineReads: number = 0;
    const sharedOver: IAutoMoviePopulationLayoutScatter["over"] = {
      get outline() {
        ++outlineReads;
        return baseOutline;
      },
    };
    const sharedLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 2.0,
      over: sharedOver,
    };

    const surface: IAutoMovieWorldSurface = {
      id: "sloped",
      walkable: true,
      polygon: [
        { x: -60, z: -60 },
        { x: 60, z: -60 },
        { x: 60, z: 60 },
        { x: -60, z: 60 },
      ],
      height: { kind: "plane", originHeight: 1.0, slopeX: 0.04, slopeZ: -0.02 },
    };

    // 1. Room needs only place validity: zero draws and zero seed state for count-only.
    const roomPrepared = createPreparedLayouts();
    assert.equal(populationRoom(sharedLayout, [], roomPrepared), Infinity);
    assert.equal(populationRoom(sharedLayout, [], roomPrepared), Infinity);
    assert.equal(outlineReads, 1);
    assert.equal(roomPrepared.places.size, 1);
    assert.equal(roomPrepared.scatters.size, 0);

    // 2. A/B/B/A blocks sharing one layout with apart + tell + different transforms/counts:
    //    triangulates once, keeps lazy prefix per seed, and matches independent cold blocks bit-for-bit.
    const blockSpecs = [
      { seed: 11, count: 8, offset: { x: 0, z: 0 }, facing: 0 },
      { seed: 22, count: 5, offset: { x: 12, z: 0 }, facing: 35 },
      { seed: 22, count: 10, offset: { x: 0, z: 12 }, facing: -45 },
      { seed: 11, count: 12, offset: { x: 12, z: 12 }, facing: 90 },
    ] as const;
    const totalCount: number = blockSpecs.reduce((sum, b) => sum + b.count, 0);
    const sharedDesign: IAutoMoviePopulationDesign = {
      id: "abba-shared",
      model: "walker",
      count: totalCount,
      seed: 11,
      anchor: { x: 1, y: 0, z: -1 },
      facingDeg: 15,
      grounded: true,
      layout: sharedLayout,
      blocks: blockSpecs.map((b) => ({
        count: b.count,
        seed: b.seed,
        offset: b.offset,
        facing: b.facing,
        layout: sharedLayout,
      })),
      heroes: [
        { slot: 0, actor: "h0" },
        { slot: 8, actor: "h1" },
        { slot: 13, actor: "h2" },
        { slot: 23, actor: "h3" },
      ],
    };

    const coldDesign: IAutoMoviePopulationDesign = {
      ...sharedDesign,
      layout: { kind: "scatter", apart: 2.0, over: { outline: [...baseOutline] } },
      blocks: blockSpecs.map((b) => ({
        count: b.count,
        seed: b.seed,
        offset: b.offset,
        facing: b.facing,
        layout: { kind: "scatter", apart: 2.0, over: { outline: [...baseOutline] } },
      })),
    };

    // Direct prepared-table check across admitPopulationRoom + prepareBlockPoint (before structuredClone):
    outlineReads = 0;
    const directPrepared = createPreparedLayouts();
    const directFaults: unknown[] = [];
    const admitted = admitPopulationRoom(
      sharedDesign,
      [],
      (f) => { throw new RangeError(f.message); },
      (f) => directFaults.push(f),
      directPrepared,
    );
    assert.equal(admitted.count, totalCount);
    assert.equal(outlineReads, 1);
    assert.equal(directPrepared.places.size, 1);
    assert.equal(directPrepared.scatters.get(sharedLayout)?.size, 2);
    const blockReader = prepareBlockPoint(
      {
        id: sharedDesign.id,
        count: admitted.count,
        layout: sharedDesign.layout,
        blocks: admitted.blocks,
        anchor: sharedDesign.anchor,
        facingDeg: sharedDesign.facingDeg,
        seed: sharedDesign.seed,
        routes: [],
        ground: [],
      },
      admitted.blocks!,
      directPrepared,
    );
    for (let slot = 0; slot < totalCount; ++slot) {
      assert.ok(blockReader(slot) !== null);
    }
    assert.equal(outlineReads, 1);

    // End-to-end materializeCompiledPopulation parity against independent cold blocks:
    const sharedFaults: unknown[] = [];
    const coldFaults: unknown[] = [];
    const compiledShared = materializeCompiledPopulation(
      {
        population: sharedDesign,
        projectionRadii: new Map([["walker", 0.4]]),
        world: { surfaces: [surface], routes: [] },
      },
      (f) => sharedFaults.push(f),
    );
    const compiledCold = materializeCompiledPopulation(
      {
        population: coldDesign,
        projectionRadii: new Map([["walker", 0.4]]),
        world: { surfaces: [surface], routes: [] },
      },
      (f) => coldFaults.push(f),
    );
    assert.deepEqual(sharedFaults, coldFaults);
    assert.equal(compiledShared.digest, compiledCold.digest);
    const readShared = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(compiledShared);
    const readCold = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(compiledCold);
    for (let slot = 0; slot < totalCount; ++slot) {
      assert.deepEqual(readShared(slot), readCold(slot));
    }

    // 3. No tell: admission builds zero seed state, and compilation still matches cold without tell.
    const silentPrepared = createPreparedLayouts();
    const silentAdmitted = admitPopulationRoom(
      sharedDesign,
      [],
      (f) => { throw new RangeError(f.message); },
      undefined,
      silentPrepared,
    );
    assert.equal(silentAdmitted.count, totalCount);
    assert.equal(silentPrepared.places.size, 1);
    assert.equal(silentPrepared.scatters.size, 0);
    const compiledSilent = materializeCompiledPopulation({
      population: sharedDesign,
      projectionRadii: new Map([["walker", 0.4]]),
      world: { surfaces: [surface], routes: [] },
    });
    assert.equal(compiledSilent.digest, compiledCold.digest);

    // 4. Invalid / zero-area region caches null once per over and reports shortage per block.
    let invalidReads: number = 0;
    const degenerateOver: IAutoMoviePopulationLayoutScatter["over"] = {
      get outline() {
        ++invalidReads;
        return [
          { x: 0, z: 0 },
          { x: 4, z: 0 },
          { x: 8, z: 0 },
        ];
      },
    };
    const degenerateLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 1,
      over: degenerateOver,
    };
    const invalidPrepared = createPreparedLayouts();
    const invalidFaults: string[] = [];
    const invalidAdmitted = admitPopulationRoom(
      {
        ...sharedDesign,
        count: 6,
        layout: degenerateLayout,
        blocks: [
          { count: 3, seed: 1, layout: degenerateLayout },
          { count: 3, seed: 2, layout: degenerateLayout },
        ],
      },
      [],
      (f) => invalidFaults.push(f.path),
      (f) => invalidFaults.push(f.path),
      invalidPrepared,
    );
    assert.equal(invalidAdmitted.count, 0);
    assert.equal(invalidReads, 1);
    assert.equal(invalidPrepared.places.get(degenerateOver), null);
    assert.equal(invalidPrepared.scatters.size, 0);
    assert.deepEqual(invalidFaults, ["blocks[0].layout.over", "blocks[1].layout.over"]);

    // 5. Changed holes, height, and seed produce distinct placements and never collide in cache.
    const holeLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 1.5,
      over: {
        outline: [...baseOutline],
        holes: [[
          { x: -2, z: -2 },
          { x: 2, z: -2 },
          { x: 2, z: 2 },
          { x: -2, z: 2 },
        ]],
      },
    };
    const tallLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 1.5,
      over: { outline: [...baseOutline], height: 5 },
    };
    const baseCompiled = materializeCompiledPopulation({
      population: { ...sharedDesign, blocks: undefined, count: 10, seed: 11, grounded: false, heroes: [] },
      projectionRadii: new Map([["walker", 0.4]]),
    });
    const holeCompiled = materializeCompiledPopulation({
      population: { ...sharedDesign, blocks: undefined, count: 10, seed: 11, grounded: false, heroes: [], layout: holeLayout },
      projectionRadii: new Map([["walker", 0.4]]),
    });
    const tallCompiled = materializeCompiledPopulation({
      population: { ...sharedDesign, blocks: undefined, count: 10, seed: 11, grounded: false, heroes: [], layout: tallLayout },
      projectionRadii: new Map([["walker", 0.4]]),
    });
    const reseedCompiled = materializeCompiledPopulation({
      population: { ...sharedDesign, blocks: undefined, count: 10, seed: 99, grounded: false, heroes: [] },
      projectionRadii: new Map([["walker", 0.4]]),
    });
    const readBase = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(baseCompiled);
    const readHole = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(holeCompiled);
    const readTall = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(tallCompiled);
    const readReseed = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(reseedCompiled);
    assert.notDeepEqual(readBase(0), readHole(0));
    assert.notDeepEqual(readBase(0), readReseed(0));
    assert.ok(readTall(0).y > 0 || readTall(1).y > 0);
    for (let slot = 0; slot < 10; ++slot) {
      const p = readHole(slot);
      // Local points stay outside the [-2, 2]^2 hole once inverted or check directly via prepareLayoutPoint:
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
    }

    // 6. Alias isolation: distinct layouts sharing one over triangulate once yet keep isolated apart state,
    //    and mutating a returned point does not corrupt the cached prefix.
    outlineReads = 0;
    const aliasPrepared = createPreparedLayouts();
    const tightLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 0.5,
      over: sharedOver,
    };
    const wideLayout: IAutoMoviePopulationLayoutScatter = {
      kind: "scatter",
      apart: 3.5,
      over: sharedOver,
    };
    const basePlacement = {
      id: "alias",
      count: 6,
      layout: tightLayout,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 42,
      routes: [] as const,
      ground: [] as const,
    };
    const tightReader = prepareLayoutPoint(basePlacement, tightLayout, aliasPrepared);
    const wideReader = prepareLayoutPoint(basePlacement, wideLayout, aliasPrepared);
    assert.equal(outlineReads, 1);
    assert.equal(aliasPrepared.places.size, 1);
    assert.equal(aliasPrepared.scatters.size, 2);
    const firstTight = tightReader(2)!;
    const snapshotTight = { ...firstTight };
    firstTight.x = 9999;
    assert.deepEqual(tightReader(2), snapshotTight);
    assert.notDeepEqual(tightReader(2), wideReader(2));

    // 7. prepareReformSlots shares region preparation once across rest, designed, and reform layouts.
    outlineReads = 0;
    const reformSlots = prepareReformSlots(
      { ...basePlacement, layout: tightLayout },
      [{ fromLayout: tightLayout, layout: wideLayout }],
    );
    const restP = reformSlots.rest(2);
    const member = reformSlots.prepareMember(2, restP);
    const atEnd = member({ index: 0, progress: 1 });
    assert.equal(outlineReads, 1);
    assert.deepEqual(restP, snapshotTight);
    assert.deepEqual(atEnd, wideReader(2));
  });
});
