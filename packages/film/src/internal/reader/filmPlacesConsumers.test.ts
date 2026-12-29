import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("AutoMovieFilmPresentation place consumers (#8813, #8817, #8818, #8819, #8820, #8829, #8831)", (): void => {
  test("prepareEnvironmentMedia resolves underwater water medium (#8829) and wall-bounded air & rain cover (#8831)", (): void => {
    const underwaterMedium = { scattering: 0.2, absorption: 0.35, anisotropy: 0.7 };
    const hallSmoke = { scattering: 0.08, absorption: 0.02, anisotropy: 0.4 };
    const decl = {
      type: "environment",
      id: "water-air-env",
      entries: [
        {
          id: "coast",
          type: "place",
          content: {
            type: "terrain",
            water: [
              {
                id: "lagoon",
                height: 2,
                depth: 5,
                outline: { type: "rectangle", x: -10, z: -10, width: 20, depth: 20 },
                grade: { slope: 1 },
                finish: { material: "water" },
                medium: underwaterMedium,
                waves: {
                  type: "gerstner",
                  level: 0,
                  waves: [
                    { length: 8, amplitude: 0.4, steepness: 0.2, direction: { x: 1, z: 0 }, phase: 0 },
                  ],
                },
              },
            ],
          },
        },
        {
          id: "hall",
          type: "place",
          content: {
            type: "enclosed",
            extrude: {
              outline: { type: "rectangle", x: 20, z: -5, width: 10, depth: 10 },
              base: 0,
              height: 4,
            },
            air: {
              medium: hallSmoke,
              covered: true,
              precipitation: { density: 50, sizeMeters: 0.002, speedMetersPerSecond: 6 },
            },
          },
        },
        {
          id: "booth",
          type: "place",
          content: {
            type: "enclosed",
            inside: ["hall"],
            extrude: {
              outline: { type: "rectangle", x: 23, z: -2, width: 4, depth: 4 },
              base: 0,
              height: 3,
            },
            air: {
              medium: null,
              covered: true,
            },
          },
        },
      ],
    } as unknown as IAutoMovieEnvironmentDeclaration;

    const handle = AutoMovieFilmPresentation.prepareEnvironmentMedia(decl);
    assert.ok(handle !== null);
    assert.equal(handle.waterQuery?.wavesPreparedCount, 1);

    // #8829: Submerged camera below lagoon surface gets underwaterMedium; above crest gets [].
    const submerged = handle.mediaAt({ x: 0, y: 0.5, z: 0 }, 0);
    assert.deepEqual(submerged, [underwaterMedium]);
    const aboveWater = handle.mediaAt({ x: 0, y: 4.0, z: 0 }, 0);
    assert.deepEqual(aboveWater, []);

    // #8831: Inside hall gets hallSmoke; inside inner clear booth (medium: null) clears to [];
    // outside walls gets []; rain under covered hall is null.
    const inHall = handle.mediaAt({ x: 21, y: 1.5, z: 0 }, 0);
    assert.equal(inHall.length, 1);
    assert.equal(inHall[0]!.scattering, hallSmoke.scattering);
    const inClearBooth = handle.mediaAt({ x: 25, y: 1.5, z: 0 }, 0);
    assert.deepEqual(inClearBooth, []);
    const outsideWalls = handle.mediaAt({ x: 40, y: 1.5, z: 0 }, 0);
    assert.deepEqual(outsideWalls, []);
    assert.equal(handle.precipitationAt({ x: 21, y: 1.5, z: 0 }), null);
  });

  test("selectShotOccurrences culls distant placements conservatively across beauty vs shadow/panoramic passes (#8819)", (): void => {
    const makeStage = (count: number) => {
      const placements = Array.from({ length: count }, (_, i) => ({
        id: `p-${i}`,
        path: [`p-${i}`],
        iterations: [],
        frame: { position: { x: i * 10, y: 0, z: 0 }, rotation: IDENTITY_ROT },
        bounds:
          i === count - 1
            ? null
            : {
                min: { x: i * 10 - 1, y: 0, z: -1 },
                max: { x: i * 10 + 1, y: 2, z: 1 },
              },
      }));
      const draws = placements.map((p) => ({
        placement: p.id,
        model: { id: p.id },
      }));
      return {
        stage: { placements } as unknown as Pick<IAutoMovieCompiledEnvironment, "placements">,
        draws: draws as unknown as readonly IAutoMovieCompilerEnvironment.IDraw[],
      };
    };

    const nearBox = { min: { x: -2, y: -1, z: -2 }, max: { x: 12, y: 4, z: 2 } };
    const { stage: sN, draws: dN } = makeStage(20);
    const { stage: s2N, draws: d2N } = makeStage(40);
    let readsN = 0;
    let reads2N = 0;
    const beautyN = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [{ kind: "beauty", volume: nearBox }],
      provenBeautyHidden: new Set(["p-1"]),
      onCandidateRead: () => {
        ++readsN;
      },
    });
    const beauty2N = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: s2N,
      draws: d2N,
      passes: [{ kind: "beauty", volume: nearBox }],
      provenBeautyHidden: new Set(["p-1"]),
      onCandidateRead: () => {
        ++reads2N;
      },
    });
    // Distant placements stay pruned at both N and 2N; p-1 culled in beauty; unbounded last placement always retained.
    assert.equal(beautyN.keptIds.has("p-0"), true);
    assert.equal(beauty2N.keptIds.has("p-0"), true);
    assert.equal(beautyN.keptIds.has("p-1"), false);
    assert.equal(beautyN.keptIds.has("p-19"), true);
    assert.equal(beautyN.keptIds.has("p-10"), false);
    assert.equal(readsN, reads2N);

    // Shadow pass overlapping p-1 MUST retain p-1 even though beauty-only cover hid it!
    const withShadow = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [
        { kind: "beauty", volume: nearBox },
        { kind: "shadow", volume: nearBox },
      ],
      provenBeautyHidden: new Set(["p-1"]),
    });
    assert.equal(withShadow.keptIds.has("p-1"), true);

    // Unbounded panoramic pass retains every placement.
    const panoramic = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [{ kind: "panoramic", volume: null }],
    });
    assert.equal(panoramic.placements.length, 20);
  });

  test("prepareWallReleases evaluates timed wall handoff and refuses opening crossings without compiling sibling walls (#8818)", (): void => {
    const compiledWalls: string[] = [];
    const decl = {
      type: "environment",
      id: "wall-env",
      entries: [
        {
          id: "hall",
          type: "place",
          content: {
            type: "building",
            wallThickness: 0.2,
            slabThickness: 0.2,
            finish: { material: "plaster" },
            levels: [
              {
                id: "ground",
                height: 3,
                rooms: [],
                walls: [
                  { from: "room-a", to: "room-b" },
                  {
                    from: "room-a",
                    to: null,
                    edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
                    releases: [
                      {
                        id: "panel-a",
                        outline: [
                          { x: 0.5, y: 0.5 },
                          { x: 2.5, y: 0.5 },
                          { x: 2.5, y: 2.5 },
                          { x: 0.5, y: 2.5 },
                        ],
                        densityKgPerM3: 2000,
                      },
                      {
                        id: "bad-cross",
                        outline: [
                          { x: 3.5, y: 0.5 },
                          { x: 4.5, y: 0.5 },
                          { x: 4.5, y: 1.5 },
                          { x: 3.5, y: 1.5 },
                        ],
                      },
                    ],
                  },
                ],
                openings: [
                  {
                    id: "door-1",
                    kind: "door",
                    wall: { from: "room-a", to: null },
                    along: { at: 4.5 },
                    sill: 0,
                    fill: { type: "clear", width: 1, height: 2 },
                  },
                ],
              },
            ],
          },
        },
      ],
    } as unknown as IAutoMovieEnvironmentDeclaration;

    const handle = AutoMovieFilmPresentation.prepareWallReleases(decl, (id) =>
      compiledWalls.push(id),
    );
    assert.ok(handle !== null);
    const expectedWallId = "hall/ground/room-a->outdoors#1";
    // Sibling wall without releases is never compiled.
    assert.deepEqual(compiledWalls, [expectedWallId]);
    // Crossing release refused naming both ids.
    assert.ok(
      handle.faults.some((m) => m.includes("bad-cross") && m.includes("door-1")),
      `faults=${JSON.stringify(handle.faults)}`,
    );

    const stagedBodyShape = { id: "body-panel-a" } as unknown as IAutoMovieEnvironmentCollisionShape;
    const replacements = new Map([["panel-a", { from: 2.0, bodyShape: stagedBodyShape }]]);
    const before = handle.atInstant(expectedWallId, 1.5, replacements)!;
    const after = handle.atInstant(expectedWallId, 2.5, replacements)!;
    assert.equal(before.hasInnerSeamFace, false);
    assert.equal(before.openPortals.length, 0);
    assert.equal(before.pieceObstacles.length, 1);
    assert.equal(after.hasInnerSeamFace, true);
    assert.equal(after.openPortals.length, 1);
    assert.equal(after.pieceObstacles.length, 1);
    assert.strictEqual(after.pieceObstacles[0], stagedBodyShape);
    assert.equal(before.pieceMassKg, after.pieceMassKg);
  });

  test("preparePlacePopulation binds seats/lanes/ground, clearAreas exclusions, stable per-key seeds, and timed hero handoff (#8817, #8820)", (): void => {
    const anchors = new Map<string, IAutoMovieRigidTransform>([
      ["auditorium/seat-0", { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }],
      ["auditorium/seat-1", { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY_ROT }],
      ["auditorium/seat-2", { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT }],
      ["auditorium/aisle", { position: { x: 6, y: 0, z: 0 }, rotation: IDENTITY_ROT }],
    ]);
    const design = {
      id: "crowd-a",
      model: "guest",
      count: 4,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 101,
      layout: { type: "grid", rows: 1, columns: 4, spacing: 1 },
      heroes: [{ slot: 0, actor: "lead", from: 1.0, to: 3.0 }],
      place: {
        environment: "auditorium",
        sites: [
          ["auditorium", "seat-0"],
          ["auditorium", "seat-1"],
          ["auditorium", "seat-2"],
        ],
        lanes: [["auditorium", "aisle"]],
        ground: true,
        clearAreas: [["auditorium", "aisle"]],
      },
    } as unknown as IAutoMoviePopulationDesign;

    const at0 = AutoMovieFilmPresentation.preparePlacePopulation({
      design,
      second: 0.5,
      resolveAnchor: (path) => anchors.get(path.join("/")) ?? null,
      sampleGround: (pt) => ({
        height: 1.25 + pt.x * 0.1,
        normal: { x: 0, y: 1, z: 0 },
        material: null,
        spaceId: "auditorium",
      }),
    });
    // Before hero handoff: slots 0, 1, 2 placed on grounded seats; aisle excluded by clearAreas.
    assert.deepEqual(at0.members.map((m) => m.key), [
      "auditorium/seat-0",
      "auditorium/seat-1",
      "auditorium/seat-2",
    ]);
    assert.equal(at0.members[1]!.position.y, 1.45);
    assert.deepEqual(at0.excludedSites, ["auditorium/aisle"]);

    // During hero handoff (t=2.0): slot 0 suppressed for hero "lead"; surviving seat-1 and seat-2 keep identical seeds (#8820).
    const at2 = AutoMovieFilmPresentation.preparePlacePopulation({
      design,
      second: 2.0,
      resolveAnchor: (path) => anchors.get(path.join("/")) ?? null,
      sampleGround: (pt) => ({
        height: 1.25 + pt.x * 0.1,
        normal: { x: 0, y: 1, z: 0 },
        material: null,
        spaceId: "auditorium",
      }),
    });
    assert.deepEqual(at2.members.map((m) => m.key), [
      "auditorium/seat-1",
      "auditorium/seat-2",
    ]);
    assert.equal(at2.members[0]!.seed, at0.members[1]!.seed);
    assert.equal(at2.members[1]!.seed, at0.members[2]!.seed);
    assert.deepEqual(at2.omittedHeroes, [{ slot: 0, actor: "lead" }]);
  });

  test("public AutoMovieFilmPresentation.prepareCrossingRoute reaches joinEnvironmentLinks over half-open intervals (#8813)", (): void => {
    const graphA: IAutoMovieEnvironmentRouteGraph = {
      portals: [
        { id: "in", spaceId: "a", kind: "opening", frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }, width: 1.2, height: 2.1 },
        { id: "edge", spaceId: "a", kind: "landing", frame: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY_ROT }, width: 1.2, height: 2.1 },
      ],
      links: [
        {
          connectorId: "a-walk",
          from: "in",
          to: "edge",
          length: 2,
          fixtureId: null,
          sections: [{ kind: "level", spaceId: "a", surfaceId: null, support: "floor", width: 1.2, height: 2.1, availableStart: null, points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }] }],
        },
      ],
    };
    const graphB: IAutoMovieEnvironmentRouteGraph = {
      portals: [
        { id: "door", spaceId: "b", kind: "opening", frame: { position: { x: 2.1, y: 0, z: 0 }, rotation: IDENTITY_ROT }, width: 1.2, height: 2.1 },
        { id: "end", spaceId: "b", kind: "landing", frame: { position: { x: 5, y: 0, z: 0 }, rotation: IDENTITY_ROT }, width: 1.2, height: 2.1 },
      ],
      links: [
        {
          connectorId: "b-walk",
          from: "door",
          to: "end",
          length: 2.9,
          fixtureId: null,
          sections: [{ kind: "level", spaceId: "b", surfaceId: null, support: "floor", width: 1.2, height: 2.1, availableStart: null, points: [{ x: 2.1, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }] }],
        },
      ],
    };
    const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [
        { occurrenceId: "hall", graph: graphA },
        { occurrenceId: "car", graph: graphB },
      ],
      links: [
        { id: "step", fromOccurrence: "hall", fromPortal: "edge", toOccurrence: "car", toPortal: "door", reach: 0.4 },
      ],
    });
    const ok = planner.cross({
      from: "hall/in",
      to: "car/end",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ) =>
          occ === "hall"
            ? { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY_ROT }
            : { position: { x: 2.1, y: 0, z: 0 }, rotation: IDENTITY_ROT },
      },
    });
    assert.equal(ok.admitted, true);
    assert.ok(ok.route?.connectors.includes("step"));
  });
});
