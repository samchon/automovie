import type {
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayoutScatter,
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
});
