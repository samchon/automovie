import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationSlot,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineMath,
  AutoMovieEnginePopulationRuntime,
} from "../index";

describe("prepareCompiledFormationSlot", (): void => {
  it("binds the terrain and promoted slots once for interleaved static reads", (): void => {
    const formation: IAutoMovieCompiledFormation = compiledFormation(23);
    let terrainReads: number = 0;
    let heroReads: number = 0;
    const read = AutoMovieEnginePopulationRuntime.prepareCompiledFormationSlot({
      ...formation,
      get ground(): IAutoMovieWorldSurface[] {
        ++terrainReads;
        return formation.ground;
      },
      get heroes(): IAutoMovieCompiledFormation["heroes"] {
        ++heroReads;
        return formation.heroes;
      },
    });
    const readFlat =
      AutoMovieEnginePopulationRuntime.prepareCompiledFormationSlot({
        ...compiledFormation(23),
        ground: [],
      });

    assert.deepEqual([terrainReads, heroReads], [1, 1]);
    const rear: IAutoMovieFormationSlot = read(2);
    const hero: IAutoMovieFormationSlot = read(1);
    const front: IAutoMovieFormationSlot = read(0);

    // A 90-degree heading turns four metres of rank depth into +X. The bank
    // raises the middle rank by two metres relative to the anchor. The last
    // rank is outside the bank and retains the anchor height.
    assert.ok(vclose(front.position, { x: 4, y: 5, z: 2 }, 1e-12));
    assert.ok(vclose(hero.position, { x: 8, y: 7, z: 2 }, 1e-12));
    assert.ok(vclose(rear.position, { x: 12, y: 5, z: 2 }, 1e-12));
    assert.ok(vclose(readFlat(1).position, { x: 8, y: 5, z: 2 }, 1e-12));
    assert.deepEqual([front.node, front.actor], [
      "formation:line:slot:000000",
      null,
    ]);
    assert.deepEqual([hero.node, hero.actor, hero.model, hero.facingDeg], [
      "guide",
      "guide",
      "member",
      90,
    ]);
    assert.deepEqual(read(2), rear);
    assert.deepEqual(read(1), hero);
    assert.deepEqual([terrainReads, heroReads], [1, 1]);
  });

  it("binds motion phase to the full seed and slot independently of placement", (): void => {
    const seed: number = 23;
    const highWordSeed: number = seed + 2 ** 32;
    // This reader supplies a position already prepared by the caller.
    const position = (slot: number): IAutoMovieVector3 => ({
      x: slot,
      y: 0,
      z: 0,
    });
    const read = AutoMovieEnginePopulationRuntime.prepareCompiledFormationSlot(
      compiledFormation(seed),
      position,
    );
    const readHighWord =
      AutoMovieEnginePopulationRuntime.prepareCompiledFormationSlot(
        compiledFormation(highWordSeed),
        position,
      );
    const hero: IAutoMovieFormationSlot = read(1);
    const otherSeed: IAutoMovieFormationSlot = readHighWord(1);
    const otherSlot: IAutoMovieFormationSlot = read(0);

    const phaseDomain: number = 0x70686173;
    assert.equal(
      hero.motionPhase,
      AutoMovieEngineMath.seededValue(seed, 1, phaseDomain),
    );
    assert.equal(
      otherSeed.motionPhase,
      AutoMovieEngineMath.seededValue(highWordSeed, 1, phaseDomain),
    );
    assert.equal(
      otherSlot.motionPhase,
      AutoMovieEngineMath.seededValue(seed, 0, phaseDomain),
    );
    assert.notEqual(hero.motionPhase, otherSeed.motionPhase);
    assert.notEqual(hero.motionPhase, otherSlot.motionPhase);
    assert.deepEqual(hero.position, { x: 1, y: 0, z: 0 });
    assert.deepEqual(read(1), hero);
  });

  it("refuses values on either side of the slot range without affecting valid reads", (): void => {
    const read = AutoMovieEnginePopulationRuntime.prepareCompiledFormationSlot(
      compiledFormation(23),
    );
    for (const slot of [-1, 3])
      assert.throws((): IAutoMovieFormationSlot => read(slot), {
        name: "RangeError",
        message: `Formation "line" slot ${slot} is outside 0..2.`,
      });
    assert.equal(read(2).node, "formation:line:slot:000002");
  });
});

/** Supply the compact record without invoking the formation compiler. */
function compiledFormation(seed: number): IAutoMovieCompiledFormation {
  const bank: IAutoMovieWorldSurface = {
    id: "bank",
    polygon: [
      { x: 2, z: 0 },
      { x: 9, z: 0 },
      { x: 9, z: 4 },
      { x: 2, z: 4 },
    ],
    height: { kind: "plane", originHeight: 9, slopeX: 0.5, slopeZ: 0 },
    walkable: true,
  };
  return {
    version: 1,
    id: "line",
    count: 3,
    anonymousCount: 2,
    model: "member",
    layout: {
      kind: "line",
      files: 1,
      ranks: 3,
      spacing: { lateral: 1, depth: 4 },
    },
    anchor: { x: 4, y: 5, z: 2 },
    ground: [bank],
    facingDeg: 90,
    seed,
    bounds: { min: { x: 4, y: 5, z: 2 }, max: { x: 12, y: 7, z: 2 } },
    centroid: { x: 8, y: 17 / 3, z: 2 },
    projectionRadius: 0.5,
    chunks: [],
    heroes: [
      {
        slot: 1,
        actor: "guide",
        transform: {
          translation: { x: 8, y: 7, z: 2 },
          rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
    lod: [],
    phase: { seed: AutoMovieEngineMath.mixSeed(seed, 0x70686173) },
    digest: "",
  };
}
