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
});
