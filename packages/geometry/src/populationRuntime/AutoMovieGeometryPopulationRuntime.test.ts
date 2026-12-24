import { materializeCompiledFormationInventory } from "../internal/population-runtime/materializeCompiledFormationInventory";
import { materializeCompiledInstanceSetInventory } from "../internal/population-runtime/materializeCompiledInstanceSetInventory";
import { selectInstancePrototype } from "../internal/population-runtime/selectInstancePrototype";
import { createSourceOracle } from "../internal/population-runtime/createSourceOracle";
import { AutoMovieGeometryCanonicalJson } from "../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryFormationChunkSize } from "./AutoMovieGeometryFormationChunkSize";
import { AutoMovieGeometryInstanceChunkSize } from "./AutoMovieGeometryInstanceChunkSize";
import { AutoMovieGeometryMath } from "../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryPopulationFormation } from "./AutoMovieGeometryPopulationFormation";
import { AutoMovieGeometryWorld } from "../space/AutoMovieGeometryWorld";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { nclose, qclose, throwsError, vclose } from "@automovie/config";
import { IAutoMovieCompiledFormation, IAutoMovieCompiledFormationHero, IAutoMovieCompiledFormationLod, IAutoMovieCompiledInstancePrototype, IAutoMovieCompiledInstanceSet, IAutoMovieFormationChunk, IAutoMovieFormationDesign, type IAutoMovieFormationSlot, IAutoMovieInstanceChunk, IAutoMovieInstanceSetDesign, type IAutoMovieInstanceSetPlacement, type IAutoMovieInstanceSlot, IAutoMovieModel, IAutoMovieModelLod, type IAutoMovieQuaternion, type IAutoMovieSelectInstancePrototype, type IAutoMovieVector3, IAutoMovieWorldRoute, IAutoMovieWorldSurface } from "@automovie/interface";
import { describe, it, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { createModel } from "../internal/test/engine/createModel";
import { test12ValuesClose } from "../internal/test/engine/test12ValuesClose";
import { createInstanceVariationPlacement as crowd } from "../internal/test/population/createInstanceVariationPlacement";
import { INSTANCE_SLOT_TEST_ROAD as road } from "../internal/test/population/INSTANCE_SLOT_TEST_ROAD";
import { instanceSlotTestExplicit } from "../internal/test/population/instanceSlotTestExplicit";
import { instanceSlotTestLattice } from "../internal/test/population/instanceSlotTestLattice";
import { instanceSlotTestOnRoad as onRoad } from "../internal/test/population/instanceSlotTestOnRoad";
import { instanceSlotTestPlacement as placement } from "../internal/test/population/instanceSlotTestPlacement";
import { instanceSlotTestScatter as scatter } from "../internal/test/population/instanceSlotTestScatter";
import { sampleInstanceVariationSlots as slots } from "../internal/test/population/sampleInstanceVariationSlots";

import { AutoMovieGeometryPopulationRuntime } from "./AutoMovieGeometryPopulationRuntime";

describe("prepareCompiledFormationSlot", (): void => {
  it("binds the terrain and promoted slots once for interleaved static reads", (): void => {
    const formation: IAutoMovieCompiledFormation = compiledFormation(23);
    let terrainReads: number = 0;
    let heroReads: number = 0;
    const read = AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot({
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
      AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot({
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
    const read = AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot(
      compiledFormation(seed),
      position,
    );
    const readHighWord =
      AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot(
        compiledFormation(highWordSeed),
        position,
      );
    const hero: IAutoMovieFormationSlot = read(1);
    const otherSeed: IAutoMovieFormationSlot = readHighWord(1);
    const otherSlot: IAutoMovieFormationSlot = read(0);

    assert.notEqual(hero.motionPhase, otherSeed.motionPhase);
    assert.notEqual(hero.motionPhase, otherSlot.motionPhase);
    assert.deepEqual(hero.position, { x: 1, y: 0, z: 0 });
    assert.deepEqual(read(1), hero);
  });

  it("spreads the motion phases of a crowd evenly over one cycle", (): void => {
    const count: number = 10_000;
    const bins: number[] = new Array<number>(10).fill(0);
    const read = AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot(
      { ...compiledFormation(23), count, anonymousCount: count - 1 },
      (slot: number): IAutoMovieVector3 => ({ x: slot, y: 0, z: 0 }),
    );
    for (let slot: number = 0; slot < count; ++slot) {
      const phase: number = read(slot).motionPhase;
      assert.ok(phase >= 0 && phase < 1, `phase ${phase} of slot ${slot}`);
      bins[Math.floor(10 * phase)]! += 1;
    }
    // A tenth of the members falls in each tenth, within five standard deviations.
    const deviation: number = Math.sqrt(count * 0.1 * 0.9);
    for (const [bin, found] of bins.entries())
      assert.ok(Math.abs(found - count / 10) <= 5 * deviation, `${found} members in tenth ${bin}`);
  });

  it("refuses values on either side of the slot range without affecting valid reads", (): void => {
    const read = AutoMovieGeometryPopulationRuntime.prepareCompiledFormationSlot(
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
    phase: { seed: AutoMovieGeometryMath.mixSeed(seed, 0x70686173) },
    digest: "",
  };
}

describe("AutoMovieGeometryPopulationRuntime.materializeCompiledFormation", (): void => {
  /**
   * One chunk plus one member, in a single rank one metre apart along x.
   *
   * File `slot` stands at `x = slot - 512`, so the rank spans -512 to 512 and the
   * first chunk ends one metre short of the last member.
   */
  function column(
    overrides: Partial<IAutoMovieFormationDesign> = {},
  ): IAutoMovieFormationDesign {
    return {
      id: "column",
      model: "member",
      count: AutoMovieGeometryFormationChunkSize + 1,
      layout: {
        kind: "line",
        files: AutoMovieGeometryFormationChunkSize + 1,
        ranks: 1,
        spacing: { lateral: 1, depth: 1 },
      },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 11,
      capabilities: [],
      // Out of slot order on purpose: the compiled heroes are ordered by slot.
      heroOverrides: [
        { slot: AutoMovieGeometryFormationChunkSize, actor: "rear" },
        { slot: 0, actor: "front" },
      ],
      ...overrides,
    };
  }

  /** One fresh skeletonless box model group carrying the given id. */
  function model(id: string): IAutoMovieModel {
    return {
      ...createModel(null),
      id,
    };
  }

  /**
   * A declared hero tier, a near tier of the base group, and a far tier of a
   * group nobody supplied.
   */
  const TIERS: IAutoMovieModelLod[] = [
    { tier: "hero", minimumPixels: 200, deadband: 0.1, model: "member-hero" },
    { tier: "near", minimumPixels: 20, deadband: 0.1, model: "member" },
    { tier: "far", minimumPixels: 0, deadband: 0, model: "member-far" },
  ];

  /** The supplied model groups: the base and its hero group, but no far group. */
  function groups(): Map<string, IAutoMovieModel> {
    return new Map([
      ["member", model("member")],
      ["member-hero", model("member-hero")],
    ]);
  }

  /** The Node builder's digest of one value's canonical JSON. */
  function nodeDigest(value: unknown): string {
    return `sha256:${createHash("sha256").update(AutoMovieGeometryCanonicalJson.canonicalize(value), "utf8").digest("hex")}`;
  }

  /** A flat rectangle from one ground-plan point to another, `width` across. */
  function strip(
    id: string,
    from: { x: number; z: number },
    to: { x: number; z: number },
    width: number,
  ): IAutoMovieWorldSurface {
    return AutoMovieGeometryWorld.ramp({
      id,
      from,
      to,
      width,
      baseHeight: 0,
      rise: 0,
      walkable: true,
    });
  }

  /**
   * A formation compiles to compact placement laws, summaries and repeatable
   * digests.
   *
   * Hand geometry anchors one rank of 1,025 members a metre apart. Node crypto
   * independently hashes bytes from the shared canonicalizer; this checks the
   * engine's digest implementation for these records, not every canonicalization
   * decision or historical compiled identity.
   *
   * Scenarios:
   *
   * 1. One member past a chunk makes two chunks: the first 1,024 members and the
   *    last one, each with its exact bounds and centroid, and each counting its
   *    anonymous members after the hero standing in it is excluded.
   * 2. Heroes compile in slot order at their authored unturned positions, with a
   *    heading quaternion; a quarter heading turns that quaternion a quarter
   *    about +Y.
   * 3. Anonymous members keep every declared tier in order, whatever its name; a
   *    tier whose model group is supplied carries the Node digest of that group,
   *    and every tier carries its runtime model id. A formation declaring no
   *    tiers draws through one unbounded tier of its base group.
   * 4. The member radius is the largest tier radius: a stated one, or the reach of
   *    the group's own surface. A tier with neither borrows the base group's, a
   *    millimetre stays a millimetre, and a base with neither is refused, as is a
   *    radius of zero.
   * 5. Only terrain reaching the rank's own footprint is snapshotted, in declared
   *    order; a surface beyond it on each of the four sides is dropped.
   * 6. The record's digest is the Node digest of every other field, identical for
   *    identical input and different for another seed, with and without terrain.
   * 7. Omitted tiers and terrain compile a record with no terrain and one tier at
   *    the stated radius, and a hero outside the formation refuses compilation.
   */
  test("A formation compiles to compact placement laws, summaries and repeatable digests", (): void => {
    // 1. Chunks.
    const compiled: IAutoMovieCompiledFormation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([["member", 0.5]]),
        formation: column(),
      });
    const [first, last]: IAutoMovieFormationChunk[] = compiled.chunks;
    assert.deepEqual(namedFacts([
        ["two", (): boolean => compiled.chunks.length === 2],
        [
          "firstRange",
          (): boolean =>
            first!.index === 0 && first!.start === 0 && first!.count === 1_024,
        ],
        ["firstAnonymous", (): boolean => first!.anonymousCount === 1_023],
        [
          "firstBounds",
          (): boolean =>
            vclose(first!.bounds.min, { x: -512, y: 0, z: 0 }, 0) &&
            vclose(first!.bounds.max, { x: 511, y: 0, z: 0 }, 0),
        ],
        [
          "firstCentroid",
          (): boolean => vclose(first!.centroid, { x: -0.5, y: 0, z: 0 }, 1e-9),
        ],
        [
          "lastRange",
          (): boolean =>
            last!.index === 1 && last!.start === 1_024 && last!.count === 1,
        ],
        ["lastAnonymous", (): boolean => last!.anonymousCount === 0],
        [
          "lastBounds",
          (): boolean =>
            vclose(last!.bounds.min, { x: 512, y: 0, z: 0 }, 0) &&
            vclose(last!.bounds.max, { x: 512, y: 0, z: 0 }, 0),
        ],
        [
          "lastCentroid",
          (): boolean => vclose(last!.centroid, { x: 512, y: 0, z: 0 }, 0),
        ],
        [
          "total",
          (): boolean =>
            compiled.count === 1_025 && compiled.anonymousCount === 1_023,
        ],
        [
          "totalBounds",
          (): boolean =>
            nclose(compiled.bounds.min.x, -512, 0) &&
            nclose(compiled.bounds.max.x, 512, 0),
        ],
        [
          "totalCentroid",
          (): boolean => vclose(compiled.centroid, { x: 0, y: 0, z: 0 }, 1e-9),
        ],
      ]), {
        two: true,
        firstRange: true,
        firstAnonymous: true,
        firstBounds: true,
        firstCentroid: true,
        lastRange: true,
        lastAnonymous: true,
        lastBounds: true,
        lastCentroid: true,
        total: true,
        totalBounds: true,
        totalCentroid: true,
      }, "one member past a chunk compiles to two exact chunks");

    // 2. Heroes.
    const turned: IAutoMovieCompiledFormation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([["member", 0.5]]),
        formation: column({ facingDeg: 90 }),
      });
    assert.deepEqual(namedFacts([
        [
          "order",
          (): boolean =>
            compiled.heroes
              .map((hero: IAutoMovieCompiledFormationHero): string => hero.actor)
              .join(",") === "front,rear",
        ],
        [
          "front",
          (): boolean =>
            vclose(
              compiled.heroes[0]!.transform.translation,
              { x: -512, y: 0, z: 0 },
              0,
            ),
        ],
        [
          "rear",
          (): boolean =>
            vclose(
              compiled.heroes[1]!.transform.translation,
              { x: 512, y: 0, z: 0 },
              0,
            ),
        ],
        [
          "unturned",
          (): boolean =>
            qclose(
              compiled.heroes[0]!.transform.rotation,
              { x: 0, y: 0, z: 0, w: 1 },
              1e-12,
            ),
        ],
        [
          "unitScale",
          (): boolean =>
            vclose(compiled.heroes[0]!.transform.scale, { x: 1, y: 1, z: 1 }, 0),
        ],
        [
          "quarter",
          (): boolean =>
            qclose(
              turned.heroes[0]!.transform.rotation,
              { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
              1e-12,
            ),
        ],
      ]), {
        order: true,
        front: true,
        rear: true,
        unturned: true,
        unitScale: true,
        quarter: true,
      }, "heroes compile in slot order at their slot, turned by the heading");

    // 3. Tiers.
    const models: Map<string, IAutoMovieModel> = groups();
    const withTiers: IAutoMovieCompiledFormation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        formation: column({ lod: TIERS }),
        models,
      });
    assert.deepEqual(namedFacts([
        [
          "tiers",
          (): boolean =>
            withTiers.lod
              .map(
                (item: IAutoMovieCompiledFormationLod): string =>
                  item.tier,
              )
              .join(",") === "hero,near,far",
        ],
        [
          "digests",
          (): boolean =>
            withTiers.lod[0]!.modelDigest ===
              nodeDigest(models.get("member-hero")) &&
            withTiers.lod[1]!.modelDigest === nodeDigest(models.get("member")),
        ],
        [
          "models",
          (): boolean =>
            withTiers.lod
              .map(
                (item: IAutoMovieCompiledFormationLod): string =>
                  item.runtimeModel,
              )
              .join() ===
              "automovie:model:member-hero,automovie:model:member,automovie:model:member-far" &&
            withTiers.lod
              .map((item: IAutoMovieCompiledFormationLod): string => item.model)
              .join() === "member-hero,member,member-far",
        ],
        [
          "defaultTier",
          (): boolean =>
            compiled.lod.length === 1 &&
            compiled.lod[0]!.tier === "full" &&
            compiled.lod[0]!.minimumPixels === 0 &&
            compiled.lod[0]!.model === "member",
        ],
      ]), {
        tiers: true,
        digests: true,
        models: true,
        defaultTier: true,
      }, "anonymous members keep every tier and bind each model group digest");

    // 4. Radius.
    function radius(
      radii: ReadonlyArray<readonly [string, number]>,
      lod: IAutoMovieModelLod[] = TIERS,
    ): number {
      return AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        formation: column({ lod }),
        models,
        projectionRadii: new Map(radii),
      }).projectionRadius;
    }
    assert.deepEqual(namedFacts([
        [
          "largest",
          (): boolean =>
            nclose(
              radius([
                ["member", 0.4],
                ["member-far", 1.2],
              ]),
              1.2,
              0,
            ),
        ],
        ["borrowsBase", (): boolean => nclose(radius([["member", 0.4]]), 0.4, 0)],
        // The groups are boxes of 0.4 by 0.6 by 0.2 m about their root.
        ["measured", (): boolean => nclose(radius([]), Math.sqrt(0.14), 1e-12)],
        [
          "millimetre",
          (): boolean => nclose(radius([["member", 0.001]], []), 0.001, 0),
        ],
        [
          "unknownRefuses",
          (): boolean =>
            throwsError(
              (): IAutoMovieCompiledFormation =>
                AutoMovieGeometryPopulationRuntime.materializeCompiledFormation(
                  { formation: column() },
                ),
              'Population model "member" has no geometry to measure and no stated radius.',
            ),
        ],
        [
          "zeroRefuses",
          (): boolean =>
            throwsError(
              (): number => radius([["member", 0]]),
              'Population model "member" has the radius 0 m; a size is positive and finite.',
            ),
        ],
      ]), {
        largest: true,
        borrowsBase: true,
        measured: true,
        millimetre: true,
        unknownRefuses: true,
        zeroRefuses: true,
      }, "the member radius is the largest stated or measured tier radius");

    // 5. Terrain snapshot. The rank's footprint is x in [-512, 512] at z = 0.
    const under: IAutoMovieWorldSurface = strip(
      "under",
      { x: -600, z: 0 },
      { x: 600, z: 0 },
      2,
    );
    const alsoUnder: IAutoMovieWorldSurface = strip(
      "also-under",
      { x: -10, z: 0 },
      { x: 10, z: 0 },
      2,
    );
    const grounded: IAutoMovieCompiledFormation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([["member", 0.5]]),
        formation: column(),
        surfaces: [
          strip("east", { x: 600, z: 0 }, { x: 700, z: 0 }, 2),
          alsoUnder,
          strip("west", { x: -700, z: 0 }, { x: -600, z: 0 }, 2),
          strip("north", { x: -10, z: 7.5 }, { x: 10, z: 7.5 }, 5),
          under,
          strip("south", { x: -10, z: -7.5 }, { x: 10, z: -7.5 }, 5),
        ],
      });
    assert.deepEqual(namedFacts([
        [
          "reaching",
          (): boolean =>
            grounded.ground
              .map((surface: IAutoMovieWorldSurface): string => surface.id)
              .join(",") === "also-under,under",
        ],
        [
          "levelSummary",
          (): boolean =>
            vclose(grounded.bounds.min, compiled.bounds.min, 0) &&
            vclose(grounded.bounds.max, compiled.bounds.max, 0),
        ],
      ]), { reaching: true, levelSummary: true }, "only terrain reaching the footprint is snapshotted, in declared order");

    // 6. Digest.
    const { digest, ...core }: IAutoMovieCompiledFormation = compiled;
    const {
      digest: groundedDigest,
      ...groundedCore
    }: IAutoMovieCompiledFormation = grounded;
    assert.deepEqual(namedFacts([
        ["node", (): boolean => digest === nodeDigest(core)],
        [
          "nodeGrounded",
          (): boolean => groundedDigest === nodeDigest(groundedCore),
        ],
        [
          "repeatable",
          (): boolean =>
            AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
              projectionRadii: new Map([["member", 0.5]]),
              formation: column(),
            }).digest === digest,
        ],
        [
          "seed",
          (): boolean =>
            AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
              projectionRadii: new Map([["member", 0.5]]),
              formation: column({ seed: 12 }),
            }).digest !== digest,
        ],
        ["terrain", (): boolean => groundedDigest !== digest],
      ]), {
        node: true,
        nodeGrounded: true,
        repeatable: true,
        seed: true,
        terrain: true,
      }, "the digest is the Node digest of the record and follows its input");

    // 7. Defaults and refusal.
    assert.deepEqual(namedFacts([
        ["noTerrain", (): boolean => compiled.ground.length === 0],
        ["halfMetre", (): boolean => nclose(compiled.projectionRadius, 0.5, 0)],
        [
          "heroOutside",
          (): boolean =>
            throwsError(
              (): IAutoMovieCompiledFormation =>
                AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
                  projectionRadii: new Map([["member", 0.5]]),
                  formation: column({
                    count: 2,
                    layout: {
                      kind: "line",
                      files: 2,
                      ranks: 1,
                      spacing: { lateral: 1, depth: 1 },
                    },
                    heroOverrides: [{ slot: 5, actor: "outside" }],
                  }),
                }),
              'Formation "column" slot 5 is outside 0..1',
            ),
        ],
      ]), { noTerrain: true, halfMetre: true, heroOutside: true }, "defaults compile a bare record and a hero outside the unit refuses");
  });
});

describe("AutoMovieGeometryPopulationRuntime.compiledFormationSlot", (): void => {
  /** Thirty dressed members in five files, two of them promoted to heroes. */
  function unit(): IAutoMovieFormationDesign {
    return {
      id: "levy",
      model: "member",
      count: 30,
      layout: {
        kind: "line",
        files: 5,
        ranks: 6,
        spacing: { lateral: 2, depth: 3 },
        dressing: { lateral: 0.3, depth: 0.2 },
      },
      anchor: { x: 4, y: 1, z: 2 },
      facingDeg: 30,
      seed: 42,
      capabilities: [],
      heroOverrides: [
        { slot: 7, actor: "captain" },
        { slot: 22, actor: "standard" },
      ],
    };
  }

  /** A bank rising half a metre per metre toward +z under the whole unit. */
  const bank: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
    id: "bank",
    from: { x: 0, z: -20 },
    to: { x: 0, z: 40 },
    width: 80,
    baseHeight: 1 - 11,
    rise: 30,
    walkable: true,
  });

  /**
   * A member regenerated from a compiled formation is the member the grounded
   * design places, hero or anonymous.
   *
   * The compiled record spells a hero as a promoted slot and carries its terrain
   * as a snapshot, so the regenerator reads both from the record. The design
   * regenerator is the other spelling of the same identity law; this pins the two
   * equal on every authored slot. Because both paths share their placement and
   * record helpers, parity is supplemented by the independently authored bank
   * equation and literal hero/anonymous identity expectations.
   *
   * Scenarios:
   *
   * 1. Every slot of a dressed, turned unit on a bank regenerates from the compiled
   *    record exactly as the design regenerates it with the same terrain, down to
   *    node, actor, model, position, heading and motion phase.
   * 2. A hero slot is named by its actor and an anonymous slot by the formation id
   *    and six-digit slot, from the compiled record and from the design alike.
   * 3. The design without its terrain places a member up the bank at the anchor's
   *    own height, which is the flat answer a compiled record does not give.
   * 4. A slot outside the formation refuses.
   */
  test("A member regenerated from a compiled formation is the member the grounded design places, hero or anonymous", (): void => {
    const design: IAutoMovieFormationDesign = unit();
    const compiled: IAutoMovieCompiledFormation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        projectionRadii: new Map([["member", 0.5]]),
        formation: design,
        surfaces: [bank],
      });
    const regenerated: IAutoMovieFormationSlot[] = Array.from(
      { length: design.count },
      (_: unknown, slot: number): IAutoMovieFormationSlot =>
        AutoMovieGeometryPopulationRuntime.compiledFormationSlot(compiled, slot),
    );

    assert.ok(test12ValuesClose(
        regenerated,
        Array.from(
          { length: design.count },
          (_: unknown, slot: number): IAutoMovieFormationSlot =>
            AutoMovieGeometryPopulationFormation.formationSlot(
              { ...design, ground: compiled.ground },
              slot,
            ),
        ),
      ), "a compiled member is the member the grounded design places");

    assert.ok(regenerated.length === 30 &&
        regenerated.every((member: IAutoMovieFormationSlot): boolean =>
          nclose(member.position.y, member.position.z / 2, 1e-9),
        ), "every compiled member stands on the independently authored bank y=z/2");
    const upTheBank: IAutoMovieFormationSlot = regenerated.reduce(
      (
        highest: IAutoMovieFormationSlot,
        member: IAutoMovieFormationSlot,
      ): IAutoMovieFormationSlot =>
        member.position.z > highest.position.z ? member : highest,
    );
    assert.deepEqual(namedFacts([
        [
          "hero",
          (): boolean =>
            regenerated[7]!.node === "captain" &&
            regenerated[7]!.actor === "captain",
        ],
        [
          "anonymous",
          (): boolean =>
            regenerated[3]!.node === "formation:levy:slot:000003" &&
            regenerated[3]!.actor === null,
        ],
        [
          "onTheBank",
          (): boolean =>
            compiled.ground.length === 1 &&
            upTheBank.position.y > design.anchor.y + 1,
        ],
        [
          "flatWithoutTerrain",
          (): boolean =>
            nclose(
              AutoMovieGeometryPopulationFormation.formationSlot(
                design,
                upTheBank.slot,
              ).position.y,
              design.anchor.y,
              1e-12,
            ),
        ],
        [
          "designHero",
          (): boolean =>
            AutoMovieGeometryPopulationFormation.formationSlot(design, 7).node ===
              "captain" &&
            AutoMovieGeometryPopulationFormation.formationSlot(design, 7).actor ===
              "captain",
        ],
        [
          "designAnonymous",
          (): boolean =>
            AutoMovieGeometryPopulationFormation.formationSlot(design, 3).node ===
              "formation:levy:slot:000003" &&
            AutoMovieGeometryPopulationFormation.formationSlot(design, 3).actor ===
              null,
        ],
        [
          "outside",
          (): boolean =>
            throwsError(
              (): IAutoMovieFormationSlot =>
                AutoMovieGeometryPopulationRuntime.compiledFormationSlot(
                  compiled,
                  30,
                ),
              'Formation "levy" slot 30 is outside 0..29',
            ),
        ],
      ]), {
        hero: true,
        anonymous: true,
        onTheBank: true,
        flatWithoutTerrain: true,
        designHero: true,
        designAnonymous: true,
        outside: true,
      }, "a compiled member keeps its identity and stands on its terrain");
  });
});

describe("AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet", (): void => {
  /** One chunk plus one member in a single row, one metre apart along x. */
  function row(
    overrides: Partial<IAutoMovieInstanceSetDesign> = {},
  ): IAutoMovieInstanceSetDesign {
    return {
      id: "hedge",
      model: "tree",
      count: AutoMovieGeometryInstanceChunkSize + 1,
      layout: {
        kind: "grid",
        rows: 1,
        columns: AutoMovieGeometryInstanceChunkSize + 1,
        spacing: { x: 1, z: 1 },
      },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 3,
      variation: { scale: { min: 1, max: 1 }, palette: ["#2f6f2f"], traits: [] },
      ...overrides,
    };
  }

  const lane: IAutoMovieWorldRoute = {
    id: "lane",
    waypoints: [
      { x: 0, z: 0 },
      { x: 20, z: 0 },
    ],
    width: 3,
  };

  /** The base tree's declared tiers: a hero tier and a near tier of itself. */
  const TREE_TIERS: IAutoMovieModelLod[] = [
    { tier: "hero", minimumPixels: 100, deadband: 0.1, model: "tree-hero" },
    { tier: "near", minimumPixels: 0, deadband: 0, model: "tree" },
  ];

  /** The shrub prototype's declared tiers: a near tier of itself and a far tier. */
  const SHRUB_TIERS: IAutoMovieModelLod[] = [
    { tier: "near", minimumPixels: 50, deadband: 0.1, model: "shrub" },
    { tier: "far", minimumPixels: 0, deadband: 0, model: "shrub-far" },
  ];

  /** The supplied tree model group, hashed into every tier that names it. */
  const models: Map<string, IAutoMovieModel> = new Map<string, IAutoMovieModel>([
    ["tree", { ...createModel(null), id: "tree" }],
  ]);

  function nodeDigest(value: unknown): string {
    return `sha256:${createHash("sha256").update(AutoMovieGeometryCanonicalJson.canonicalize(value), "utf8").digest("hex")}`;
  }

  /**
   * An instance set compiles to a compact record that keeps its laws, its route
   * snapshot and one resolved prototype table, with repeatable selected digests.
   *
   * Expectations are hand geometry on one row of 1,025 members a metre apart,
   * declared weights and radii, or the Node builder's digest of canonical JSON.
   *
   * Scenarios:
   *
   * 1. One member past a chunk makes two chunks with exact bounds and centroids.
   * 2. Without a prototype table the record carries the base `default` alone and
   *    takes its radius and the tiers the set declares for its base group,
   *    keeping a declared hero tier that a formation would drop, because an
   *    instance set has no heroes.
   * 3. A table of tall 2 and short 1 compiles with the default first at weight one;
   *    the default keeps the set's tiers, a prototype declaring no tiers draws
   *    through one near tier of its group, a prototype declaring tiers keeps its
   *    own, a supplied group's tier carries its Node digest, each prototype takes
   *    its own radius, and the set's radius is the largest.
   * 4. A route layout snapshots its route as a copy, a local layout records none,
   *    and the laws are copied rather than shared with the design.
   * 5. An unavailable route and a route of no length refuse compilation.
   * 6. The digest is the Node digest of every other field, repeatable, and different
   *    for another seed; omitted tiers and model groups compile one tier of the
   *    base group at its stated radius.
   * 7. Five points are visited once in ascending order, yielding three chunks with
   *    independent centroids and a whole bounds/centroid summary.
   */
  test("an instance set compiles to a compact record that keeps its laws, its route snapshot and one resolved prototype table, with repeatable selected digests", (): void => {
    // 1. Chunks.
    const compiled: IAutoMovieCompiledInstanceSet =
      AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
        instanceSet: row({ lod: TREE_TIERS }),
        world: { routes: [] },
        projectionRadii: new Map([["tree", 1.5]]),
      });
    const [first, last]: IAutoMovieInstanceChunk[] = compiled.chunks;
    assert.deepEqual(namedFacts([
        ["two", (): boolean => compiled.chunks.length === 2],
        [
          "firstRange",
          (): boolean => first!.start === 0 && first!.count === 1_024,
        ],
        [
          "firstBounds",
          (): boolean =>
            vclose(first!.bounds.min, { x: -512, y: 0, z: 0 }, 0) &&
            vclose(first!.bounds.max, { x: 511, y: 0, z: 0 }, 0),
        ],
        [
          "firstCentroid",
          (): boolean => vclose(first!.centroid, { x: -0.5, y: 0, z: 0 }, 1e-9),
        ],
        ["lastRange", (): boolean => last!.start === 1_024 && last!.count === 1],
        [
          "lastBounds",
          (): boolean =>
            vclose(last!.bounds.min, { x: 512, y: 0, z: 0 }, 0) &&
            vclose(last!.bounds.max, { x: 512, y: 0, z: 0 }, 0),
        ],
        [
          "lastCentroid",
          (): boolean => vclose(last!.centroid, { x: 512, y: 0, z: 0 }, 0),
        ],
        [
          "totalCentroid",
          (): boolean => vclose(compiled.centroid, { x: 0, y: 0, z: 0 }, 1e-9),
        ],
      ]), {
        two: true,
        firstRange: true,
        firstBounds: true,
        firstCentroid: true,
        lastRange: true,
        lastBounds: true,
        lastCentroid: true,
        totalCentroid: true,
      }, "one member past a chunk compiles to two exact chunks");

    // 2. No table: the record carries the base `default` alone, so every
    // slot's `prototype` resolves, and keeps its declared base tiers and radius.
    assert.deepEqual(namedFacts([
        [
          "noTable",
          (): boolean =>
            compiled.prototypes !== undefined &&
            compiled.prototypes.length === 1 &&
            compiled.prototypes[0]!.id === "default" &&
            compiled.prototypes[0]!.model === "tree" &&
            compiled.prototypes[0]!.weight === 1,
        ],
        [
          "tiers",
          (): boolean =>
            compiled.lod
              .map(
                (item: IAutoMovieCompiledFormationLod): string =>
                  item.tier,
              )
              .join(",") === "hero,near",
        ],
        ["radius", (): boolean => nclose(compiled.projectionRadius, 1.5, 0)],
      ]), { noTable: true, tiers: true, radius: true }, "a set without a table carries the base default alone and keeps its declared base tiers and radius");

    // 3. Table.
    const tabled: IAutoMovieCompiledInstanceSet =
      AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
        instanceSet: row({
          lod: TREE_TIERS,
          prototypes: [
            { id: "tall", model: "tall-tree", weight: 2 },
            { id: "short", model: "shrub", weight: 1, lod: SHRUB_TIERS },
          ],
        }),
        world: { routes: [] },
        models,
        projectionRadii: new Map([
          ["tree", 1.5],
          ["tall-tree", 3],
          ["shrub", 0.25],
        ]),
      });
    const [base, tall, short]: IAutoMovieCompiledInstancePrototype[] =
      tabled.prototypes!;
    assert.deepEqual(namedFacts([
        [
          "order",
          (): boolean =>
            tabled
              .prototypes!.map(
                (prototype: IAutoMovieCompiledInstancePrototype): string =>
                  prototype.id,
              )
              .join(",") === "default,tall,short",
        ],
        [
          "weights",
          (): boolean =>
            nclose(base!.weight, 1, 0) &&
            nclose(tall!.weight, 2, 0) &&
            nclose(short!.weight, 1, 0),
        ],
        [
          "models",
          (): boolean =>
            base!.model === "tree" &&
            tall!.model === "tall-tree" &&
            short!.model === "shrub",
        ],
        [
          "undeclaredDrawsNear",
          (): boolean =>
            tall!.lod.length === 1 &&
            tall!.lod[0]!.tier === "full" &&
            tall!.lod[0]!.model === "tall-tree",
        ],
        [
          "declaredTiersKept",
          (): boolean =>
            short!.lod
              .map(
                (item: IAutoMovieCompiledFormationLod): string =>
                  `${item.tier}:${item.model}`,
              )
              .join(",") === "near:shrub,far:shrub-far",
        ],
        [
          "groupDigest",
          (): boolean =>
            base!.lod[1]!.modelDigest === nodeDigest(models.get("tree")) &&
            short!.lod[0]!.modelDigest !== base!.lod[1]!.modelDigest,
        ],
        [
          "ownRadii",
          (): boolean =>
            nclose(base!.projectionRadius, 1.5, 0) &&
            nclose(tall!.projectionRadius, 3, 0) &&
            nclose(short!.projectionRadius, 0.25, 0),
        ],
        ["largest", (): boolean => nclose(tabled.projectionRadius, 3, 0)],
        [
          "baseTiers",
          (): boolean =>
            tabled.lod
              .map((item: IAutoMovieCompiledFormationLod): string => item.model)
              .join(",") === "tree-hero,tree",
        ],
      ]), {
        order: true,
        weights: true,
        models: true,
        undeclaredDrawsNear: true,
        declaredTiersKept: true,
        groupDigest: true,
        ownRadii: true,
        largest: true,
        baseTiers: true,
      }, "a declared table compiles with the default first at weight one");

    // 4. Route snapshot and copied laws.
    const alongDesign: IAutoMovieInstanceSetDesign = row({
      count: 4,
      layout: { kind: "along-route", route: "lane", lateralJitter: 0.5 },
    });
    const along: IAutoMovieCompiledInstanceSet =
      AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
        projectionRadii: new Map([["tree", 0.5]]),
        instanceSet: alongDesign,
        world: { routes: [lane] },
      });
    assert.deepEqual(namedFacts([
        [
          "snapshot",
          (): boolean =>
            along.route !== null &&
            along.route !== lane &&
            along.route.waypoints !== lane.waypoints &&
            along.route.waypoints.every(
              (point: { x: number; z: number }, index: number): boolean =>
                point !== lane.waypoints[index],
            ) &&
            test12ValuesClose(along.route, lane) &&
            along.route.waypoints.length === 2 &&
            along.route.id === "lane",
        ],
        ["localRecordsNone", (): boolean => compiled.route === null],
        [
          "layoutCopied",
          (): boolean =>
            along.layout !== alongDesign.layout &&
            test12ValuesClose(along.layout, alongDesign.layout) &&
            along.layout.kind === "along-route",
        ],
        [
          "variationCopied",
          (): boolean =>
            along.variation !== alongDesign.variation &&
            along.variation.scale !== alongDesign.variation.scale &&
            along.variation.palette !== alongDesign.variation.palette &&
            along.variation.traits !== alongDesign.variation.traits &&
            test12ValuesClose(along.variation, alongDesign.variation) &&
            along.variation.palette[0] === "#2f6f2f",
        ],
      ]), {
        snapshot: true,
        localRecordsNone: true,
        layoutCopied: true,
        variationCopied: true,
      }, "a route layout snapshots its route and the laws are copies");

    // 5. Refusals.
    assert.deepEqual(namedFacts([
        [
          "unavailable",
          (): boolean =>
            throwsError(
              (): IAutoMovieCompiledInstanceSet =>
                AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
                  projectionRadii: new Map([["tree", 0.5]]),
                  instanceSet: alongDesign,
                  world: { routes: [] },
                }),
              'references unavailable route "lane"',
            ),
        ],
        [
          "zeroLength",
          (): boolean =>
            throwsError(
              (): IAutoMovieCompiledInstanceSet =>
                AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
                  projectionRadii: new Map([["tree", 0.5]]),
                  instanceSet: alongDesign,
                  world: {
                    routes: [
                      {
                        ...lane,
                        waypoints: [
                          { x: 5, z: 5 },
                          { x: 5, z: 5 },
                        ],
                      },
                    ],
                  },
                }),
              'route "lane" must have non-zero length',
            ),
        ],
      ]), { unavailable: true, zeroLength: true }, "an unavailable or zero-length route refuses compilation");

    // 6. Digest and defaults.
    const { digest, ...core }: IAutoMovieCompiledInstanceSet = compiled;
    const bare: IAutoMovieCompiledInstanceSet =
      AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
        projectionRadii: new Map([["tree", 0.5]]),
        instanceSet: row(),
        world: { routes: [] },
      });
    assert.deepEqual(namedFacts([
        ["node", (): boolean => digest === nodeDigest(core)],
        [
          "repeatable",
          (): boolean =>
            AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
              instanceSet: row({ lod: TREE_TIERS }),
              world: { routes: [] },
              projectionRadii: new Map([["tree", 1.5]]),
            }).digest === digest,
        ],
        [
          "seed",
          (): boolean =>
            AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
              instanceSet: row({ seed: 4, lod: TREE_TIERS }),
              world: { routes: [] },
              projectionRadii: new Map([["tree", 1.5]]),
            }).digest !== digest,
        ],
        [
          "bareTier",
          (): boolean =>
            bare.lod.length === 1 &&
            bare.lod[0]!.tier === "full" &&
            bare.lod[0]!.model === "tree",
        ],
        ["bareRadius", (): boolean => nclose(bare.projectionRadius, 0.5, 0)],
      ]), {
        node: true,
        repeatable: true,
        seed: true,
        bareTier: true,
        bareRadius: true,
      }, "the digest is the Node digest of the record and defaults compile a bare record");
    const visits: number[] = [];
    const folded: ReturnType<
      typeof AutoMovieGeometryPopulationRuntime.summarizeCompiledSlotChunks
    > = AutoMovieGeometryPopulationRuntime.summarizeCompiledSlotChunks(
      5,
      2,
      (slot: number): { x: number; y: number; z: number } => {
        visits.push(slot);
        return { x: slot, y: 2 * slot, z: -slot };
      },
    );
    assert.deepEqual(visits, [0, 1, 2, 3, 4], "one actual position evaluation per slot in order");
    assert.ok(vclose(folded.summary.bounds.min, { x: 0, y: 0, z: -4 }, 0) &&
        vclose(folded.summary.bounds.max, { x: 4, y: 8, z: 0 }, 0) &&
        vclose(folded.summary.centroid, { x: 2, y: 4, z: -2 }, 1e-12), "whole placement-point summary");
    assert.ok(folded.chunks.length === 3 &&
        folded.chunks[2]!.start === 4 &&
        folded.chunks[2]!.count === 1 &&
        vclose(folded.chunks[0]!.centroid, { x: 0.5, y: 1, z: -0.5 }, 1e-12) &&
        vclose(folded.chunks[1]!.centroid, { x: 2.5, y: 5, z: -2.5 }, 1e-12) &&
        vclose(folded.chunks[2]!.centroid, { x: 4, y: 8, z: -4 }, 1e-12), "partial final chunk and independent chunk means");
  });
});

describe("AutoMovieGeometryPopulationRuntime compiled inventories", (): void => {
  function unit(id: string): IAutoMovieFormationDesign {
    return {
      id,
      model: "member",
      count: 4,
      layout: {
        kind: "line",
        files: 2,
        ranks: 2,
        spacing: { lateral: 1, depth: 1 },
      },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 1,
      capabilities: [],
      heroOverrides: [],
    };
  }

  function grove(id: string): IAutoMovieInstanceSetDesign {
    return {
      id,
      model: "tree",
      count: 3,
      layout: { kind: "grid", rows: 1, columns: 3, spacing: { x: 2, z: 2 } },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 1,
      variation: { scale: { min: 1, max: 1 }, palette: ["#00ff00"], traits: [] },
    };
  }

  const field: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
    id: "field",
    from: { x: -5, z: -5 },
    to: { x: -5, z: 5 },
    width: 20,
    baseHeight: 0,
    rise: 2,
    walkable: true,
  });

  /**
   * A production's compiled populations are keyed by id in code-unit order, and
   * selected records match direct kernel calls with the same inputs.
   *
   * For these ASCII ids, code-unit order puts upper-case before lower-case, which
   * is not the order the designs are listed in here, so a key order that merely
   * followed insertion would fail.
   *
   * Scenarios:
   *
   * 1. Formations listed b, B, a are keyed B, a, b, and the selected B record
   *    matches a direct kernel call with radii, terrain and no model groups.
   * 2. Instance sets declared y, X, x are keyed X, x, y, and X matches the direct
   *    instance-set kernel's output for the same world, radii and no model
   *    groups.
   * 3. No formations, and a world that declares no instance sets or an empty list,
   *    compile to empty inventories.
   */
  test("A production's compiled populations are keyed by id in code-unit order, and selected records match direct kernel calls with the same inputs", (): void => {
    const radii: Map<string, number> = new Map([
      ["member", 0.75],
      ["tree", 2],
    ]);
    const formations: Readonly<Record<string, IAutoMovieCompiledFormation>> =
      materializeCompiledFormationInventory({
        formations: new Map([
          ["b", unit("b")],
          ["B", unit("B")],
          ["a", unit("a")],
        ]),
        projectionRadii: radii,
        surfaces: [field],
      });
    const world: {
      routes: never[];
      instanceSets: IAutoMovieInstanceSetDesign[];
    } = {
      routes: [],
      instanceSets: [grove("y"), grove("X"), grove("x")],
    };
    const instanceSets: Readonly<Record<string, IAutoMovieCompiledInstanceSet>> =
      materializeCompiledInstanceSetInventory({
        world,
        projectionRadii: radii,
      });

    assert.deepEqual(namedFacts([
        [
          "formationKeys",
          (): boolean => Object.keys(formations).join(",") === "B,a,b",
        ],
        [
          "instanceSetKeys",
          (): boolean => Object.keys(instanceSets).join(",") === "X,x,y",
        ],
        [
          "terrainPassedThrough",
          (): boolean => formations.a!.ground.length === 1,
        ],
        [
          "radiiPassedThrough",
          (): boolean =>
            nclose(formations.a!.projectionRadius, 0.75, 0) &&
            nclose(instanceSets.x!.projectionRadius, 2, 0),
        ],
      ]), {
        formationKeys: true,
        instanceSetKeys: true,
        terrainPassedThrough: true,
        radiiPassedThrough: true,
      }, "compiled populations are keyed in code-unit order");
    assert.ok(test12ValuesClose(
        formations.B,
        AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
          formation: unit("B"),
          projectionRadii: radii,
          surfaces: [field],
        }),
      ), "an inventory formation is the formation kernel's record");
    assert.ok(test12ValuesClose(
        instanceSets.X,
        AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
          instanceSet: grove("X"),
          world,
          projectionRadii: radii,
        }),
      ), "an inventory instance set is the instance-set kernel's record");
    assert.deepEqual(namedFacts([
        [
          "noFormations",
          (): boolean =>
            Object.keys(
              materializeCompiledFormationInventory(
                { formations: new Map() },
              ),
            ).length === 0,
        ],
        [
          "emptyInstanceSets",
          (): boolean =>
            Object.keys(
              materializeCompiledInstanceSetInventory(
                {
                  world: { routes: [], instanceSets: [] },
                },
              ),
            ).length === 0,
        ],
      ]), { noFormations: true, emptyInstanceSets: true }, "no declared population compiles to an empty inventory");
  });
});

describe("AutoMovieGeometryPopulationRuntime prototype distribution", (): void => {
  const COUNT: number = 2_000;

  /** Share of members that selected each prototype id. */
  function shares(
    members: ReadonlyArray<Pick<IAutoMovieInstanceSlot, "prototype">>,
  ): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const member of members)
      counts[member.prototype] = (counts[member.prototype] ?? 0) + 1;
    return Object.fromEntries(
      Object.entries(counts).map(
        ([id, count]: [string, number]): [string, number] => [
          id,
          count / members.length,
        ],
      ),
    );
  }

  /**
   * A two-thousand-member weighted table accounts for the default once through
   * both direct and compiled instance regeneration. Proportions and model
   * ownership keep the original statistical bounds.
   *
   * Scenarios:
   *
   * 1. Default/tall/short weights 1/2/1 produce 25/50/25 percent within four points.
   * 2. Compilation prepends the default once and retains the same population and
   *    law.
   */
  test("A two-thousand-member weighted table accounts for the default once through both direct and compiled instance regeneration", (): void => {
    // 3. Weighted table with the default first.
    const table: ReturnType<typeof crowd> = crowd({
      prototypes: [
        { id: "default", model: "body", weight: 1 },
        { id: "tall", model: "tall-body", weight: 2 },
        { id: "short", model: "short-body", weight: 1 },
      ],
    });
    const chosen: ReturnType<typeof slots> = slots(table);
    const tableShares: ReturnType<typeof shares> = shares(chosen);
    const modelOf: Record<string, string> = {
      default: "body",
      tall: "tall-body",
      short: "short-body",
    };
    assert.deepEqual(namedFacts([
        [
          "default",
          (): boolean =>
            nclose(tableShares.default!, 0.25, 0.04) &&
            Math.abs(tableShares.default! - 0.25) < 0.04,
        ],
        [
          "tall",
          (): boolean =>
            nclose(tableShares.tall!, 0.5, 0.04) &&
            Math.abs(tableShares.tall! - 0.5) < 0.04,
        ],
        [
          "short",
          (): boolean =>
            nclose(tableShares.short!, 0.25, 0.04) &&
            Math.abs(tableShares.short! - 0.25) < 0.04,
        ],
        [
          "modelFollowsPrototype",
          (): boolean =>
            chosen.every(
              (member: (typeof chosen)[number]): boolean =>
                member.model === modelOf[member.prototype!],
            ),
        ],
      ]), { default: true, tall: true, short: true, modelFollowsPrototype: true }, "a weighted table is chosen in proportion to its weights");

    // 4. The same table from a design compiles the default in once.
    const design: IAutoMovieInstanceSetDesign = {
      id: "crowd",
      model: "body",
      prototypes: [
        { id: "tall", model: "tall-body", weight: 2 },
        { id: "short", model: "short-body", weight: 1 },
      ],
      count: COUNT,
      layout: { kind: "grid", rows: 50, columns: 40, spacing: { x: 1, z: 1 } },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 12_345,
      variation: crowd().variation,
    };
    const compiled: ReturnType<
      typeof AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet
    > = AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["body", 0.5], ["tall-body", 0.5], ["short-body", 0.5]]),
      instanceSet: design,
      world: { routes: [] },
    });
    const compiledShares: ReturnType<typeof shares> = shares(slots(compiled));
    assert.deepEqual(namedFacts([
        [
          "table",
          (): boolean =>
            compiled
              .prototypes!.map(
                (
                  prototype: NonNullable<typeof compiled.prototypes>[number],
                ): string => prototype.id,
              )
              .join(",") === "default,tall,short",
        ],
        [
          "default",
          (): boolean =>
            nclose(compiledShares.default!, 0.25, 0.04) &&
            Math.abs(compiledShares.default! - 0.25) < 0.04,
        ],
        [
          "tall",
          (): boolean =>
            nclose(compiledShares.tall!, 0.5, 0.04) &&
            Math.abs(compiledShares.tall! - 0.5) < 0.04,
        ],
        [
          "short",
          (): boolean =>
            nclose(compiledShares.short!, 0.25, 0.04) &&
            Math.abs(compiledShares.short! - 0.25) < 0.04,
        ],
      ]), { table: true, default: true, tall: true, short: true }, "a compiled table regenerates with the default counted once");
  });
});

describe("AutoMovieGeometryPopulationRuntime.prepareInstanceSlot layouts", (): void => {
  /**
   * One instance member stands where its layout law puts it, from the compiled
   * shape alone.
   *
   * The member regenerator is the one law the compiled instance-set kernel and
   * the shot-source oracle share, so every placement below is read against hand
   * geometry rather than against another implementation. A local layout is laid
   * out in the set frame, turned by the heading about the anchor, and raised by
   * the anchor's height; a route member walks the route snapshot by arc length,
   * ignores the heading, and stands at the anchor's height.
   *
   * Scenarios:
   *
   * 1. A grid member at a quarter turn: column -1 of row 0 lands two metres toward
   *    +z of the anchor, and the middle column of row 1 lands three metres toward
   *    +x, which pins the rotation sense of the heading.
   * 2. A lattice member takes its layer, row and column from the slot index, with
   *    the layer rising along local Y.
   * 3. A scatter member stays inside its radius, and turning the heading rotates it
   *    about the anchor without changing its distance.
   * 4. An explicit member takes its authored translation, rotation, scale, palette,
   *    trait value and visibility, while a sibling that states none keeps the
   *    set's own values; a block missing a declared slot refuses that slot and
   *    only that slot.
   * 5. A route member is spaced by arc length on the leg that contains it: the first
   *    leg, the second leg reached after skipping the first, and the final leg
   *    reached after skipping both. The heading changes none of them, and a
   *    lateral jitter pushes a member only across its own leg, never along it.
   * 6. Refusals, each against a twin that is accepted: a slot outside the set, a
   *    missing, renamed or one-point route, a route without positive length, and
   *    an empty palette that an explicit colour then satisfies.
   */
  test("one instance member stands where its layout law puts it, from the compiled shape alone", (): void => {
    // 1. Grid at a quarter turn.
    const gridAt =
      AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(placement());
    const firstColumn: IAutoMovieInstanceSlot = gridAt(0);
    const secondRowMiddle: IAutoMovieInstanceSlot = gridAt(4);
    assert.deepEqual(namedFacts([
        [
          "firstColumn",
          (): boolean =>
            vclose(firstColumn.position, { x: 10, y: 1, z: -3 }, 1e-12),
        ],
        [
          "secondRowMiddle",
          (): boolean =>
            vclose(secondRowMiddle.position, { x: 13, y: 1, z: -5 }, 1e-12),
        ],
        [
          "node",
          (): boolean =>
            secondRowMiddle.slot === 4 &&
            secondRowMiddle.node === "instance:trees:slot:000004",
        ],
      ]), { firstColumn: true, secondRowMiddle: true, node: true }, "a grid member is laid out in the set frame and turned about the anchor");

    // 2. Lattice layers rise along local Y.
    const latticeAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      instanceSlotTestLattice(),
    );
    assert.deepEqual(namedFacts([
        [
          "first",
          (): boolean =>
            vclose(latticeAt(0).position, { x: -0.5, y: 0, z: 0 }, 1e-12),
        ],
        [
          "last",
          (): boolean =>
            vclose(latticeAt(7).position, { x: 0.5, y: 2, z: 3 }, 1e-12),
        ],
      ]), { first: true, last: true }, "a lattice member takes its layer, row and column from the slot");

    // 3. Scatter stays in its disk; the heading only rotates it.
    const levelAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      scatter(0),
    );
    const turnedAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      scatter(90),
    );
    const level: IAutoMovieVector3[] = Array.from(
      { length: 64 },
      (_: unknown, slot: number): IAutoMovieVector3 => levelAt(slot).position,
    );
    const turned: IAutoMovieVector3[] = Array.from(
      { length: 64 },
      (_: unknown, slot: number): IAutoMovieVector3 => turnedAt(slot).position,
    );
    assert.deepEqual(namedFacts([
        [
          "insideRadius",
          (): boolean =>
            level.every(
              (point: IAutoMovieVector3): boolean =>
                Math.hypot(point.x - 3, point.z - 4) <= 5 + 1e-12,
            ),
        ],
        [
          "quarterTurn",
          (): boolean =>
            level.every((point: IAutoMovieVector3, slot: number): boolean =>
              vclose(
                turned[slot]!,
                { x: 3 + (point.z - 4), y: 0, z: 4 - (point.x - 3) },
                1e-9,
              ),
            ),
        ],
      ]), { insideRadius: true, quarterTurn: true }, "a scatter member stays inside its radius and turns about the anchor");

    // 4. Explicit members.
    const quarterAboutX: IAutoMovieQuaternion = {
      x: Math.SQRT1_2,
      y: 0,
      z: 0,
      w: Math.SQRT1_2,
    };
    const explicitAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      instanceSlotTestExplicit(quarterAboutX),
    );
    const oak: IAutoMovieInstanceSlot = explicitAt(0);
    const elm: IAutoMovieInstanceSlot = explicitAt(1);
    assert.deepEqual(namedFacts([
        ["node", (): boolean => oak.node === "instance:trees:oak"],
        [
          "position",
          (): boolean => vclose(oak.position, { x: 11, y: 2, z: 3 }, 1e-12),
        ],
        ["rotation", (): boolean => qclose(oak.rotation!, quarterAboutX, 1e-12)],
        ["scale", (): boolean => vclose(oak.scale3!, { x: 2, y: 3, z: 4 }, 0)],
        ["palette", (): boolean => oak.palette === "#aa0000"],
        ["trait", (): boolean => nclose(oak.traits.height!, 9, 0)],
        ["hidden", (): boolean => oak.visible === false],
        ["defaultPrototype", (): boolean => oak.prototype === "default"],
        ["siblingPalette", (): boolean => elm.palette === "#336633"],
        [
          "siblingTrait",
          (): boolean => elm.traits.height! >= 1 && elm.traits.height! <= 2,
        ],
        ["siblingVisible", (): boolean => elm.visible === true],
        [
          "siblingIdentity",
          (): boolean => qclose(elm.rotation!, { x: 0, y: 0, z: 0, w: 1 }, 1e-12),
        ],
        [
          "missingSlot",
          (): boolean =>
            throwsError(
              (): IAutoMovieInstanceSlot => explicitAt(2),
              "slot 2 has no explicit transform",
            ),
        ],
      ]), {
        node: true,
        position: true,
        rotation: true,
        scale: true,
        palette: true,
        trait: true,
        hidden: true,
        defaultPrototype: true,
        siblingPalette: true,
        siblingTrait: true,
        siblingVisible: true,
        siblingIdentity: true,
        missingSlot: true,
      }, "an explicit member keeps what it states and a sibling keeps the set's values");

    // 5. Route members by arc length. Total 30 m, four members at 3.75 m, 11.25
    // m, 18.75 m and 26.25 m along it.
    const routeAt =
      AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(onRoad());
    const turnedRouteAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      onRoad({ facingDeg: 45 }),
    );
    const jitteredAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      onRoad({
        layout: { kind: "along-route", route: "road", lateralJitter: 1 },
      }),
    );
    assert.deepEqual(namedFacts([
        [
          "firstLeg",
          (): boolean =>
            vclose(routeAt(0).position, { x: 3.75, y: 2, z: 0 }, 1e-12),
        ],
        [
          "secondLeg",
          (): boolean =>
            vclose(routeAt(1).position, { x: 10, y: 2, z: 1.25 }, 1e-12),
        ],
        [
          "secondLegLater",
          (): boolean =>
            vclose(routeAt(2).position, { x: 10, y: 2, z: 8.75 }, 1e-12),
        ],
        [
          "finalLeg",
          (): boolean =>
            vclose(routeAt(3).position, { x: 3.75, y: 2, z: 10 }, 1e-12),
        ],
        [
          "headingIgnored",
          (): boolean =>
            [0, 1, 2, 3].every((slot: number): boolean =>
              vclose(turnedRouteAt(slot).position, routeAt(slot).position, 0),
            ),
        ],
        [
          "jitterAcrossFirstLeg",
          (): boolean => {
            const point: IAutoMovieVector3 = jitteredAt(0).position;
            return nclose(point.x, 3.75, 1e-12) && Math.abs(point.z) <= 1;
          },
        ],
        [
          "jitterAcrossSecondLeg",
          (): boolean => {
            const point: IAutoMovieVector3 = jitteredAt(1).position;
            return nclose(point.z, 1.25, 1e-12) && Math.abs(point.x - 10) <= 1;
          },
        ],
      ]), {
        firstLeg: true,
        secondLeg: true,
        secondLegLater: true,
        finalLeg: true,
        headingIgnored: true,
        jitterAcrossFirstLeg: true,
        jitterAcrossSecondLeg: true,
      }, "a route member is spaced by arc length on the leg that contains it");

    // 6. Refusals against accepted twins.
    const unavailable: string = 'references unavailable route "road"';
    const noLength: string = 'route "road" must have non-zero length';
    const noPalette: string = "has an empty palette";
    assert.deepEqual(namedFacts([
        ["lastSlotAccepted", (): boolean => gridAt(5).slot === 5],
        [
          "pastCount",
          (): boolean =>
            throwsError(
              (): IAutoMovieInstanceSlot => gridAt(6),
              "slot 6 is outside 0..5",
            ),
        ],
        [
          "negative",
          (): boolean =>
            throwsError(
              (): IAutoMovieInstanceSlot => gridAt(-1),
              "slot -1 is outside 0..5",
            ),
        ],
        ["routeAccepted", (): boolean => routeAt(0).slot === 0],
        [
          "routeMissing",
          (): boolean => {
            const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              onRoad({ route: null }),
            );
            return throwsError(
              (): IAutoMovieInstanceSlot => read(0),
              unavailable,
            );
          },
        ],
        [
          "routeRenamed",
          (): boolean => {
            const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              onRoad({ route: { ...road, id: "lane" } }),
            );
            return throwsError(
              (): IAutoMovieInstanceSlot => read(0),
              unavailable,
            );
          },
        ],
        [
          "routeOnePoint",
          (): boolean => {
            const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              onRoad({ route: { ...road, waypoints: [{ x: 0, z: 0 }] } }),
            );
            return throwsError(
              (): IAutoMovieInstanceSlot => read(0),
              unavailable,
            );
          },
        ],
        [
          "routeZeroLength",
          (): boolean => {
            const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              onRoad({
                route: {
                  ...road,
                  waypoints: [
                    { x: 1, z: 1 },
                    { x: 1, z: 1 },
                  ],
                },
              }),
            );
            return throwsError((): IAutoMovieInstanceSlot => read(0), noLength);
          },
        ],
        [
          "emptyPalette",
          (): boolean => {
            const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              placement({
                variation: {
                  scale: { min: 1, max: 1 },
                  palette: [],
                  traits: [],
                },
              }),
            );
            return throwsError((): IAutoMovieInstanceSlot => read(0), noPalette);
          },
        ],
        [
          "explicitColourSatisfiesEmptyPalette",
          (): boolean =>
            AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
              placement({
                count: 1,
                variation: { scale: { min: 1, max: 1 }, palette: [], traits: [] },
                layout: {
                  kind: "explicit",
                  transforms: [
                    {
                      id: "only",
                      translation: { x: 0, y: 0, z: 0 },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                      scale: { x: 1, y: 1, z: 1 },
                      palette: "#123456",
                    },
                  ],
                },
              }),
            )(0).palette === "#123456",
        ],
      ]), {
        lastSlotAccepted: true,
        pastCount: true,
        negative: true,
        routeAccepted: true,
        routeMissing: true,
        routeRenamed: true,
        routeOnePoint: true,
        routeZeroLength: true,
        emptyPalette: true,
        explicitColourSatisfiesEmptyPalette: true,
      }, "an instance member refuses what it cannot place and accepts its twin");
  });
});

describe("AutoMovieGeometryPopulationRuntime.prepareInstanceSlot range seeds", (): void => {
  const COUNT: number = 2_000;

  /**
   * Two thousand seeded member draws preserve scale, trait and palette ranges; changing the seed changes the same slots, while zero-width ranges retain their exact authored values.
   *
   * Scenarios:
   * 1. All 2,000 draws remain in the authored ranges and use every palette entry.
   * 2. A second seed changes more than 90% of scale draws; 64 fixed draws stay exact.
   * 3. The same prepared reader reproduces its full records in reverse slot order.
   */
  test("two thousand seeded member draws preserve scale, trait and palette ranges; changing the seed changes the same slots, while zero-width ranges retain their exact authored values", (): void => {
    const read = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(crowd());
    const members: IAutoMovieInstanceSlot[] = Array.from(
      { length: COUNT },
      (_: unknown, slot: number): IAutoMovieInstanceSlot => read(slot),
    );
    const reseeded: ReturnType<typeof slots> = slots(crowd({ seed: 54_321 }));
    const fixed: ReturnType<typeof slots> = slots(
      crowd({
        count: 64,
        layout: { kind: "grid", rows: 8, columns: 8, spacing: { x: 1, z: 1 } },
        variation: {
          scale: { min: 1.2, max: 1.2 },
          palette: ["#111111"],
          traits: [{ name: "lean", min: 0.25, max: 0.25 }],
        },
      }),
    );
    assert.deepEqual(namedFacts([
        [
          "scaleRange",
          (): boolean =>
            members.every(
              (member: (typeof members)[number]): boolean =>
                member.scale >= 0.5 && member.scale <= 1.5,
            ),
        ],
        [
          "traitRange",
          (): boolean =>
            members.every(
              (member: (typeof members)[number]): boolean =>
                member.traits.lean! >= -1 && member.traits.lean! <= 1,
            ),
        ],
        [
          "everyPaletteEntry",
          (): boolean =>
            new Set(
              members.map(
                (member: (typeof members)[number]): string => member.palette,
              ),
            ).size === 3,
        ],
        [
          "zeroWidth",
          (): boolean =>
            fixed.every(
              (member: (typeof fixed)[number]): boolean =>
                nclose(member.scale, 1.2, 1e-12) &&
                nclose(member.traits.lean!, 0.25, 1e-12),
            ),
        ],
        [
          "replay",
          (): boolean =>
            members.every((_: IAutoMovieInstanceSlot, index: number): boolean => {
              const slot: number = COUNT - 1 - index;
              return test12ValuesClose(read(slot), members[slot]);
            }),
        ],
        [
          "seedMatters",
          (): boolean =>
            members.filter(
              (member: (typeof members)[number], slot: number): boolean =>
                member.scale !== reseeded[slot]!.scale,
            ).length >
            COUNT * 0.9,
        ],
      ]), {
        scaleRange: true,
        traitRange: true,
        everyPaletteEntry: true,
        zeroWidth: true,
        replay: true,
        seedMatters: true,
      }, "a seeded value stays inside its authored range and follows its seed");
  });
});

describe("AutoMovieGeometryPopulationRuntime.prepareInstanceSlot variation", (): void => {
  const KEYS: readonly string[] = [
    "facingDeg",
    "model",
    "node",
    "palette",
    "position",
    "prototype",
    "rotation",
    "scale",
    "scale3",
    "slot",
    "traits",
    "visible",
  ];

  function keysOf(value: object): string[] {
    return Object.keys(value).sort((left: string, right: string): number =>
      left < right ? -1 : left > right ? 1 : 0,
    );
  }

  /**
   * Every slot of every set carries its prototype, rotation, scale3 and
   * visibility; a set declaring none of them reads the defaults; explicit
   * members select the declared prototype and refuse an unavailable identity.
   *
   * Scenarios:
   *
   * 1. Every slot of an undeclared set and of each enhanced declaration carries
   *    the twelve contract fields.
   * 2. Every slot of an undeclared set turned a half turn reads prototype
   *    `default`, the heading rotation, its scalar scale on each axis and
   *    `visible: true`.
   * 3. An explicit prototype resolves the named model; its adjacent missing name
   *    refuses.
   */
  test("every slot of every set carries its prototype, rotation, scale3 and visibility; explicit members select the declared prototype and refuse an unavailable identity", (): void => {
    const table: ReturnType<typeof crowd> = crowd({
      prototypes: [
        { id: "default", model: "body", weight: 1 },
        { id: "tall", model: "tall-body", weight: 2 },
        { id: "short", model: "short-body", weight: 1 },
      ],
    });
    // 1. Every slot of every set carries the twelve fields.
    const sets: Array<[string, IAutoMovieInstanceSetPlacement]> = [
      ["undeclared", crowd()],
      ["prototypes", table],
      [
        "lattice",
        crowd({
          count: 8,
          layout: {
            kind: "lattice",
            rows: 2,
            columns: 2,
            layers: 2,
            spacing: { x: 1, y: 1, z: 1 },
          },
        }),
      ],
      [
        "explicit",
        crowd({
          count: 1,
          layout: {
            kind: "explicit",
            transforms: [
              {
                id: "one",
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            ],
          },
        }),
      ],
      [
        "scale3",
        crowd({
          variation: {
            ...crowd().variation,
            scale3: { min: { x: 1, y: 1, z: 1 }, max: { x: 2, y: 2, z: 2 } },
          },
        }),
      ],
      [
        "rotationDeg",
        crowd({
          variation: {
            ...crowd().variation,
            rotationDeg: {
              x: { min: 0, max: 0 },
              y: { min: 0, max: 90 },
              z: { min: 0, max: 0 },
            },
          },
        }),
      ],
      [
        "visibleProbability",
        crowd({ variation: { ...crowd().variation, visibleProbability: 0.5 } }),
      ],
    ];
    function members(
      placement: IAutoMovieInstanceSetPlacement,
    ): IAutoMovieInstanceSlot[] {
      const read: (slot: number) => IAutoMovieInstanceSlot =
        AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(placement);
      return Array.from(
        { length: placement.count },
        (_: unknown, slot: number): IAutoMovieInstanceSlot => read(slot),
      );
    }
    assert.deepEqual(namedFacts(
      sets.map(
        ([name, placement]: [
          string,
          IAutoMovieInstanceSetPlacement,
        ]): readonly [string, () => boolean] =>
          [
            name,
            (): boolean =>
              members(placement).every(
                (member: IAutoMovieInstanceSlot): boolean =>
                  keysOf(member).join(",") === KEYS.join(","),
              ),
          ] as const,
      ),
    ), {
        undeclared: true,
        prototypes: true,
        lattice: true,
        explicit: true,
        scale3: true,
        rotationDeg: true,
        visibleProbability: true,
      }, "every slot of every set carries the four fields beside the eight placement fields");

    // 2. The undeclared defaults.
    const turned: IAutoMovieInstanceSlot[] = members(crowd({ facingDeg: 180 }));
    const halfTurn: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
    assert.deepEqual(namedFacts([
        [
          "prototype",
          (): boolean =>
            turned.every(
              (member: IAutoMovieInstanceSlot): boolean =>
                member.prototype === "default",
            ),
        ],
        [
          "rotation",
          (): boolean =>
            turned.every((member: IAutoMovieInstanceSlot): boolean =>
              qclose(member.rotation!, halfTurn, 1e-12),
            ),
        ],
        [
          "scale3",
          (): boolean =>
            turned.every(
              (member: IAutoMovieInstanceSlot): boolean =>
                member.scale3!.x === member.scale &&
                member.scale3!.y === member.scale &&
                member.scale3!.z === member.scale,
            ),
        ],
        [
          "visible",
          (): boolean =>
            turned.every(
              (member: IAutoMovieInstanceSlot): boolean =>
                member.visible === true,
            ),
        ],
      ]), {
        prototype: true,
        rotation: true,
        scale3: true,
        visible: true,
      }, "a set declaring no variation reads prototype default, its heading, its scalar scale and visibility");

    // 3. Explicit prototype selection.
    function named(prototype: string): ReturnType<typeof crowd> {
      return crowd({
        count: 1,
        prototypes: table.prototypes,
        layout: {
          kind: "explicit",
          transforms: [
            {
              id: "named",
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
              prototype,
            },
          ],
        },
      });
    }
    const shortAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      named("short"),
    );
    const missingAt = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(
      named("ghost"),
    );
    assert.deepEqual(namedFacts([
        ["named", (): boolean => shortAt(0).model === "short-body"],
        [
          "missing",
          (): boolean =>
            throwsError(
              (): IAutoMovieInstanceSlot => missingAt(0),
              'slot 0 references missing prototype "ghost"',
            ),
        ],
      ]), { named: true, missing: true }, "an explicit member selects the prototype it names");
  });
});

describe("AutoMovieGeometryPopulationRuntime instance transform axes", (): void => {
  const COUNT: number = 2_000;

  /**
   * Instance rotations compose the authored heading before fixed offsets, while seeded per-axis draws differ and uniform scale remains the same value on all axes.
   *
   * Scenarios:
   * 1. Sixteen fixed quaternion twins follow the hand-derived quarter-turn and 30-degree offset.
   * 2. All 2,000 axis draws stay in range, most axis pairs differ, and the uniform twin repeats exactly.
   */
  test("instance rotations compose the authored heading before fixed offsets, while seeded per-axis draws differ and uniform scale remains the same value on all axes", (): void => {
    // 7. Rotation composes the heading, then the seeded offset.
    const half: number = Math.SQRT1_2;
    const sin15: number = Math.sin(Math.PI / 12);
    const cos15: number = Math.cos(Math.PI / 12);
    const quarter: ReturnType<typeof slots> = slots(
      crowd({
        count: 16,
        facingDeg: 90,
        prototypes: [{ id: "default", model: "body", weight: 1 }],
      }),
    );
    const offset: ReturnType<typeof slots> = slots(
      crowd({
        count: 16,
        facingDeg: 90,
        variation: {
          ...crowd().variation,
          rotationDeg: {
            x: { min: 30, max: 30 },
            y: { min: 0, max: 0 },
            z: { min: 0, max: 0 },
          },
        },
      }),
    );
    assert.deepEqual(namedFacts([
        [
          "heading",
          (): boolean =>
            quarter.every((member: (typeof quarter)[number]): boolean =>
              qclose(member.rotation!, { x: 0, y: half, z: 0, w: half }, 1e-12),
            ),
        ],
        [
          "headingThenOffset",
          (): boolean =>
            offset.every((member: (typeof offset)[number]): boolean =>
              qclose(
                member.rotation!,
                {
                  x: half * sin15,
                  y: half * cos15,
                  z: -half * sin15,
                  w: half * cos15,
                },
                1e-12,
              ),
            ),
        ],
      ]), { heading: true, headingThenOffset: true }, "a member's rotation is the heading followed by its seeded offset");

    // 8. Per-axis scale.
    const perAxis: ReturnType<typeof slots> = slots(
      crowd({
        variation: {
          ...crowd().variation,
          scale3: { min: { x: 1, y: 2, z: 3 }, max: { x: 1.5, y: 2.5, z: 3.5 } },
        },
      }),
    );
    const uniform: ReturnType<typeof slots> = slots(
      crowd({ prototypes: [{ id: "default", model: "body", weight: 1 }] }),
    );
    assert.deepEqual(namedFacts([
        [
          "ranges",
          (): boolean =>
            perAxis.every(
              (member: (typeof perAxis)[number]): boolean =>
                member.scale3!.x >= 1 &&
                member.scale3!.x <= 1.5 &&
                member.scale3!.y >= 2 &&
                member.scale3!.y <= 2.5 &&
                member.scale3!.z >= 3 &&
                member.scale3!.z <= 3.5,
            ),
        ],
        [
          "independentAxes",
          (): boolean =>
            perAxis.filter(
              (member: (typeof perAxis)[number]): boolean =>
                member.scale3!.x - 1 !== member.scale3!.y - 2,
            ).length >
            COUNT * 0.9,
        ],
        [
          "uniformRepeats",
          (): boolean =>
            uniform.every((member: (typeof uniform)[number]): boolean =>
              vclose(
                member.scale3!,
                { x: member.scale, y: member.scale, z: member.scale },
                0,
              ),
            ),
        ],
      ]), { ranges: true, independentAxes: true, uniformRepeats: true }, "per-axis scale stays in each axis range and is drawn per axis");
  });
});

describe("AutoMovieGeometryPopulationRuntime instance visibility", (): void => {
  const COUNT: number = 2_000;

  /**
   * Visibility admission and omission retain their exact laws over the original
   * two-thousand-member population; probability zero and one are deterministic
   * endpoints.
   *
   * Scenarios:
   *
   * 1. Zero hides all and one shows all; omission shows every enhanced member.
   * 2. Probability .3 stays within the original four percentage point bound.
   */
  test("visibility admission and omission retain their exact laws over the original two-thousand-member population; probability zero and one are deterministic endpoints", (): void => {
    // 6. Visibility.
    function visibleShare(visibleProbability?: number): number {
      const shown: ReturnType<typeof slots> = slots(
        crowd({
          variation: {
            ...crowd().variation,
            ...(visibleProbability === undefined ? {} : { visibleProbability }),
          },
        }),
      );
      return (
        shown.filter(
          (member: (typeof shown)[number]): boolean => member.visible === true,
        ).length / COUNT
      );
    }
    assert.deepEqual(namedFacts([
        ["never", (): boolean => nclose(visibleShare(0), 0, 0)],
        ["always", (): boolean => nclose(visibleShare(1), 1, 0)],
        [
          "some",
          (): boolean => {
            const share: number = visibleShare(0.3);
            return nclose(share, 0.3, 0.04) && Math.abs(share - 0.3) < 0.04;
          },
        ],
        ["absent", (): boolean => nclose(visibleShare(), 1, 0)],
      ]), { never: true, always: true, some: true, absent: true }, "a visibility probability is the share of members shown");
  });
});

describe("selectInstancePrototype empty tables", (): void => {
  /**
   * A supplied empty prototype table refuses selection instead of returning undefined.
   *
   * Scenarios:
   * 1. Empty tables reject both weighted selection and explicit default selection.
   * 2. A singleton table returns its borrowed entry for weighted and explicit selection.
   */
  test("A supplied empty prototype table refuses selection instead of returning undefined", (): void => {
    const base: Omit<
      IAutoMovieSelectInstancePrototype.IInstanceSet<
        Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
      >,
      "prototypes"
    > = { id: "admission-set", seed: 19 };
    const entry: Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    > = { id: "only", model: "alternate-model", weight: 2 };
    const failures: string[] = [];

    for (const slot of [0, 7]) {
      for (const explicit of [undefined, "default"])
        if (
          !throwsError(
            (): unknown =>
              selectInstancePrototype(
                { ...base, prototypes: [] },
                slot,
                explicit,
              ),
            "admission-set",
          )
        )
          failures.push(`empty table at slot ${slot}, explicit ${explicit}`);

      for (const explicit of [undefined, "only"]) {
        try {
          if (
            selectInstancePrototype(
              { ...base, prototypes: [entry] },
              slot,
              explicit,
            ) !== entry
          )
            failures.push(`singleton identity at slot ${slot}`);
        } catch (error) {
          failures.push(`singleton table: ${String(error)}`);
        }
      }
    }

    assert.ok(failures.length === 0, `prototype table admission: ${failures.join("; ")}`);
  });
});

describe("selectInstancePrototype", (): void => {
  const SLOTS: number = 2_000;

  interface IChoice {
    id: string;
    model: string;
    weight: number;
  }

  /** Preserve the authored prototype identity, model spelling and scalar weight. */
  function choice(id: string, weight: number): IChoice {
    return {
      id,
      model: `${id}-model`,
      weight,
    };
  }

  /** A grove drawing from `prototypes`. */
  function grove(
    prototypes: IChoice[],
    seed: number = 31,
  ): {
    id: string;
    seed: number;
    prototypes: IChoice[];
  } {
    return {
      id: "grove",
      seed,
      prototypes,
    };
  }

  /** The choice each of the first `count` slots draws by weight. */
  function draws(
    source: ReturnType<typeof grove>,
    count: number = SLOTS,
  ): IChoice[] {
    return Array.from({ length: count }, (_: unknown, slot: number): IChoice =>
      selectInstancePrototype(
        source,
        slot,
        undefined,
      ),
    );
  }

  /** Observe one prototype's frequency without predicting any individual draw. */
  function share(drawn: readonly IChoice[], id: string): number {
    return (
      drawn.filter((value: IChoice): boolean => value.id === id).length /
      drawn.length
    );
  }

  /**
   * One instance slot draws its prototype by the weights its table declares, or
   * takes the one an explicit member names.
   *
   * Every expectation is a property of the declared weights rather than a draw
   * read off an implementation: a lone choice is always drawn, a zero weight is
   * never drawn by weight, shares follow the weights, and scaling every weight by
   * the same power of two changes no slot's choice. A table with no weight at all
   * asks for none of its choices, so a slot cannot draw from it.
   *
   * Scenarios:
   *
   * 1. A one-entry table draws that entry, the table's own object, on every slot.
   * 2. Weights 1:2:1 are drawn in about those shares. A zero-weight choice between
   *    two others is never drawn while its twin of weight one takes about a
   *    third; a zero-weight first choice is never drawn; a table whose weights
   *    are all zero refuses the draw; and quadrupling every weight changes no
   *    slot's choice.
   * 3. The same seed draws the same choice on every slot again, and another seed
   *    draws a different choice on most slots.
   * 4. An explicit member takes the entry it names, even one of weight zero. A
   *    name the table lacks refuses that slot by name, while the twin naming a
   *    present entry is answered.
   */
  test("one instance slot draws its prototype by the weights its table declares, or takes the one an explicit member names", (): void => {
    const lone: IChoice = choice("lone", 3);
    assert.ok(
      draws(grove([lone])).every((value: IChoice): boolean => value === lone),
      "a set with one choice draws it on every slot",
    );

    const weighted: IChoice[] = draws(
      grove([choice("a", 1), choice("b", 2), choice("c", 1)]),
    );
    const skipped: IChoice[] = draws(
      grove([choice("a", 1), choice("z", 0), choice("c", 1)]),
    );
    const twin: IChoice[] = draws(
      grove([choice("a", 1), choice("z", 1), choice("c", 1)]),
    );
    const leadingZero: IChoice[] = draws(grove([choice("z", 0), choice("b", 1)]));
    const quadrupled: IChoice[] = draws(
      grove([choice("a", 4), choice("b", 8), choice("c", 4)]),
    );
    assert.deepEqual(namedFacts([
        [
          "shareA",
          (): boolean => {
            const value: number = share(weighted, "a");
            return nclose(value, 0.25, 0.04) && Math.abs(value - 0.25) < 0.04;
          },
        ],
        [
          "shareB",
          (): boolean => {
            const value: number = share(weighted, "b");
            return nclose(value, 0.5, 0.04) && Math.abs(value - 0.5) < 0.04;
          },
        ],
        [
          "shareC",
          (): boolean => {
            const value: number = share(weighted, "c");
            return nclose(value, 0.25, 0.04) && Math.abs(value - 0.25) < 0.04;
          },
        ],
        ["zeroNeverDrawn", (): boolean => nclose(share(skipped, "z"), 0, 0)],
        [
          "zeroTwinDrawn",
          (): boolean => {
            const value: number = share(twin, "z");
            return nclose(value, 1 / 3, 0.04) && Math.abs(value - 1 / 3) < 0.04;
          },
        ],
        [
          "leadingZeroNeverDrawn",
          (): boolean => nclose(share(leadingZero, "z"), 0, 0),
        ],
        [
          "allZeroRefuses",
          (): boolean =>
            throwsError(
              (): IChoice[] =>
                draws(grove([choice("x", 0), choice("y", 0), choice("z", 0)])),
              'Instance set "grove" slot 0 draws among 3 prototypes whose weights are all zero.',
            ),
        ],
        [
          "scaleInvariant",
          (): boolean =>
            quadrupled.every(
              (value: IChoice, slot: number): boolean =>
                value.id === weighted[slot]!.id,
            ),
        ],
      ]), {
        shareA: true,
        shareB: true,
        shareC: true,
        zeroNeverDrawn: true,
        zeroTwinDrawn: true,
        leadingZeroNeverDrawn: true,
        allZeroRefuses: true,
        scaleInvariant: true,
      }, "a slot draws by the declared weights and never by a zero weight");

    const table: IChoice[] = [choice("a", 1), choice("b", 2), choice("c", 1)];
    const again: IChoice[] = draws(grove(table));
    const reseeded: IChoice[] = draws(grove(table, 32));
    assert.deepEqual(namedFacts([
        [
          "repeatable",
          (): boolean =>
            again.every(
              (value: IChoice, slot: number): boolean =>
                value.id === weighted[slot]!.id,
            ),
        ],
        [
          "seedMatters",
          (): boolean =>
            reseeded.filter(
              (value: IChoice, slot: number): boolean =>
                value.id !== again[slot]!.id,
            ).length >
            SLOTS / 2,
        ],
      ]), { repeatable: true, seedMatters: true }, "a slot's draw is its seed's");

    const sleeper: IChoice = choice("sleeper", 0);
    const named: ReturnType<typeof grove> = grove([choice("a", 1), sleeper]);
    assert.deepEqual(namedFacts([
        [
          "namedZeroWeight",
          (): boolean =>
            selectInstancePrototype(
              named,
              3,
              "sleeper",
            ) === sleeper,
        ],
        [
          "missingRefuses",
          (): boolean =>
            throwsError(
              (): IChoice =>
                selectInstancePrototype(
                  named,
                  3,
                  "ghost",
                ),
              'Instance set "grove" slot 3 references missing prototype "ghost".',
            ),
        ],
        [
          "presentTwinAnswered",
          (): boolean =>
            selectInstancePrototype(
              named,
              3,
              "a",
            ).id === "a",
        ],
      ]), {
        namedZeroWeight: true,
        missingRefuses: true,
        presentTwinAnswered: true,
      }, "an explicit member takes the entry it names or refuses a missing one");
  });
});

describe("AutoMovieGeometryPopulationRuntime source oracle", (): void => {
  const COUNT: number = 2_000;

  /** Ground rising from 1 m at z = 0 to 5 m at z = 10, ten metres across. */
  const slope: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
    id: "slope",
    from: { x: 0, z: 0 },
    to: { x: 0, z: 10 },
    width: 10,
    baseHeight: 1,
    rise: 4,
    walkable: true,
  });

  const formation: ReturnType<
    typeof AutoMovieGeometryPopulationRuntime.materializeCompiledFormation
  > = AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
    projectionRadii: new Map([["member", 0.5]]),
    formation: {
      id: "unit",
      model: "member",
      count: 12,
      layout: {
        kind: "line",
        files: 4,
        ranks: 3,
        spacing: { lateral: 1, depth: 1 },
      },
      anchor: { x: 0, y: 1, z: 1 },
      facingDeg: 0,
      seed: 5,
      capabilities: [],
      heroOverrides: [{ slot: 2, actor: "leader" }],
    },
    surfaces: [slope],
  });

  /** A crowd whose design table, default excluded, is tall 2 and short 1. */
  const crowd: ReturnType<
    typeof AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet
  > = AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
    projectionRadii: new Map([["body", 0.5], ["tall-body", 0.5], ["short-body", 0.5]]),
    instanceSet: {
      id: "crowd",
      model: "body",
      prototypes: [
        { id: "tall", model: "tall-body", weight: 2 },
        { id: "short", model: "short-body", weight: 1 },
      ],
      count: COUNT,
      layout: { kind: "grid", rows: 50, columns: 40, spacing: { x: 1, z: 1 } },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 99,
      variation: {
        scale: { min: 1, max: 1 },
        palette: ["#ffffff"],
        traits: [],
      },
    },
    world: { routes: [] },
  });

  /**
   * A shot source's deterministic helpers answer from the compiled runtime the
   * production holds.
   *
   * The oracle is what a shot source calls while it is still being compiled, so a
   * member it reports has to be the member the compiled record regenerates. The
   * regression this pins is concrete: reading a compiled instance set as a design
   * counted its default prototype twice, so a source asking for a member could be
   * told a different prototype than the one drawn for it.
   *
   * Scenarios:
   *
   * 1. Distance is Euclidean: a 3-4-12 offset is 13 metres.
   * 2. Ground height is the slope's height under a point on it, and zero over no
   *    surface at all.
   * 3. A formation member is the compiled record's member, hero included, and the
   *    unit's members follow the slope instead of standing at the anchor's
   *    height; an instance member is the compiled set's member for every slot.
   * 4. Across two thousand members the default, tall and short prototypes are chosen
   *    about 25%, 50% and 25%, not the 40%, 40% and 20% a doubled default would
   *    give.
   * 5. Unknown and inherited instance set ids refuse when binding the reader.
   *    A slot past the count refuses when reading. Unknown and inherited
   *    formation ids also refuse.
   */
  test("A shot source's deterministic helpers answer from the compiled runtime the production holds", (): void => {
    const oracle: ReturnType<
      typeof createSourceOracle
    > = createSourceOracle({
      world: { surfaces: [slope] },
      formationRuntime: { unit: formation },
      instanceSetRuntime: { crowd },
    });
    const oracleAt = oracle.instanceSlot("crowd");
    const compiledAt =
      AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(crowd);
    const members: IAutoMovieInstanceSlot[] = Array.from(
      { length: COUNT },
      (_: unknown, slot: number): IAutoMovieInstanceSlot => oracleAt(slot),
    );
    function refusesRange(task: () => unknown, message: string): boolean {
      try {
        task();
        return false;
      } catch (error) {
        return error instanceof RangeError && error.message === message;
      }
    }

    function share(prototype: string): number {
      return (
        members.filter(
          (member: IAutoMovieInstanceSlot): boolean =>
            member.prototype === prototype,
        ).length / COUNT
      );
    }

    assert.ok(test12ValuesClose(
        Array.from(
          { length: 12 },
          (
            _: unknown,
            slot: number,
          ): ReturnType<
            typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
          > => oracle.formationSlot("unit", slot),
        ),
        Array.from(
          { length: 12 },
          (
            _: unknown,
            slot: number,
          ): ReturnType<
            typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
          > =>
            AutoMovieGeometryPopulationRuntime.compiledFormationSlot(
              formation,
              slot,
            ),
        ),
      ), "the source oracle's formation members are the compiled record's");
    assert.ok(test12ValuesClose(
        members,
        Array.from(
          { length: COUNT },
          (_: unknown, slot: number): IAutoMovieInstanceSlot => compiledAt(slot),
        ),
      ), "the source oracle's instance members are the compiled set's");

    assert.deepEqual(namedFacts([
        [
          "distance",
          (): boolean =>
            nclose(
              oracle.distance({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: 15 }),
              13,
              0,
            ),
        ],
        [
          "groundOnSlope",
          (): boolean => nclose(oracle.groundHeight({ x: 0, z: 5 }), 3, 1e-12),
        ],
        [
          "groundOverNothing",
          (): boolean => nclose(oracle.groundHeight({ x: 100, z: 100 }), 0, 0),
        ],
        [
          "heroNamed",
          (): boolean => oracle.formationSlot("unit", 2).node === "leader",
        ],
        [
          "membersFollowSlope",
          (): boolean =>
            Array.from(
              { length: 12 },
              (
                _: unknown,
                slot: number,
              ): ReturnType<
                typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
              > => oracle.formationSlot("unit", slot),
            ).some(
              (
                member: ReturnType<
                  typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
                >,
              ): boolean => Math.abs(member.position.y - 1) > 0.3,
            ),
        ],
        [
          "default",
          (): boolean => {
            const value: number = share("default");
            return nclose(value, 0.25, 0.04) && Math.abs(value - 0.25) < 0.04;
          },
        ],
        [
          "tall",
          (): boolean => {
            const value: number = share("tall");
            return nclose(value, 0.5, 0.04) && Math.abs(value - 0.5) < 0.04;
          },
        ],
        [
          "short",
          (): boolean => {
            const value: number = share("short");
            return nclose(value, 0.25, 0.04) && Math.abs(value - 0.25) < 0.04;
          },
        ],
        [
          "unknownFormation",
          (): boolean =>
            throwsError(
              (): ReturnType<
                typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
              > => oracle.formationSlot("missing", 0),
              'Formation "missing" is unavailable.',
            ),
        ],
        [
          "inheritedFormation",
          (): boolean =>
            throwsError(
              (): ReturnType<
                typeof AutoMovieGeometryPopulationRuntime.compiledFormationSlot
              > => oracle.formationSlot("toString", 0),
              'Formation "toString" is unavailable.',
            ),
        ],
        [
          "instanceAddresses",
          (): boolean =>
            members[0]!.slot === 0 &&
            members[0]!.node === "instance:crowd:slot:000000" &&
            members[1_999]!.slot === 1_999 &&
            members[1_999]!.node === "instance:crowd:slot:001999",
        ],
        [
          "instancePastCount",
          (): boolean =>
            refusesRange(
              () => oracleAt(2_000),
              'Instance set "crowd" slot 2000 is outside 0..1999.',
            ),
        ],
        [
          "unknownInstanceSet",
          (): boolean =>
            refusesRange(
              () => oracle.instanceSlot("missing"),
              'Instance set "missing" is unavailable.',
            ),
        ],
        [
          "inheritedInstanceSet",
          (): boolean =>
            refusesRange(
              () => oracle.instanceSlot("constructor"),
              'Instance set "constructor" is unavailable.',
            ),
        ],
      ]), {
        distance: true,
        groundOnSlope: true,
        groundOverNothing: true,
        heroNamed: true,
        membersFollowSlope: true,
        default: true,
        tall: true,
        short: true,
        unknownFormation: true,
        inheritedFormation: true,
        instanceAddresses: true,
        instancePastCount: true,
        unknownInstanceSet: true,
        inheritedInstanceSet: true,
      }, "the source oracle answers geometry and refuses unknown runtimes");
  });
});
