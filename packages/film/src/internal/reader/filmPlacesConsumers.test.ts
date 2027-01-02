import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";
import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieSceneMedium,
  IAutoMovieSceneSky,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { preparePlaceAcoustics } from "../sound-rooms/preparePlaceAcoustics";
import { prepareStages } from "../staged/prepareStages";
import { postMotion } from "../test/staged/postMotion";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;

function wallEnvironment(): IAutoMovieCompilerEnvironment {
  const registry: IAutoMovieCompilerRegistry = { register: (definition) => definition.execute };
  function request(local?: IAutoMovieEnvironmentDeclaration): IAutoMovieCompilerRequest {
    const context = {
      digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
      member(target: string, id: string) {
        if (!local || target !== local.type || id !== local.id) return undefined;
        return { id, field: (key: keyof IAutoMovieEnvironmentDeclaration) => ({ value: local[key] }) };
      },
    } as unknown as IAutoMovieCompilerQueryContext;
    const run: IAutoMovieCompilerRequest["run"] = (_site, read) => {
      const result = read(context);
      if (result.success) return result;
      return {
        ...result,
        errors: result.errors.map((error) => ({
          ...error,
          segments: [...(error.via ?? []).flatMap((hop) => hop.segments), ...error.segments],
        })),
      };
    };
    const withLocal: IAutoMovieCompilerRequest["with"] = (source) => {
      assert.ok(source.type === "environment");
      return request(source);
    };
    return { with: withLocal, run } as IAutoMovieCompilerRequest;
  }
  return AutoMovieGeometryEnvironment.install(registry, (_, { space, replaced }) => {
    const resolved = AutoMovieGeometryModel.resolvePartSpace({ space, replacedPaths: replaced });
    assert.ok(resolved.success, JSON.stringify(resolved.success ? [] : resolved.errors));
    return { success: true, value: resolved.value };
  })(request());
}

describe("AutoMovieFilmPresentation place consumers", (): void => {
  function prepareMedia() {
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
    return { handle, underwaterMedium, hallSmoke };
  }

  test("prepareEnvironmentMedia resolves the underwater water medium", (): void => {
    const { handle, underwaterMedium } = prepareMedia();
    const submerged = handle.mediaAt({ x: 0, y: 0.5, z: 0 }, 0);
    assert.deepEqual(submerged, [underwaterMedium]);
    const aboveWater = handle.mediaAt({ x: 0, y: 4.0, z: 0 }, 0);
    assert.deepEqual(aboveWater, []);
    // The first height prepared the waves of the lagoon, and the second read them.
    assert.equal(handle.waterQuery?.wavesPreparedCount, 1);
  });

  test("prepareEnvironmentMedia bounds air and rain cover by enclosing walls", (): void => {
    const { handle, hallSmoke } = prepareMedia();
    const inHall = handle.mediaAt({ x: 21, y: 1.5, z: 0 }, 0);
    assert.equal(inHall.length, 1);
    assert.equal(inHall[0]!.scattering, hallSmoke.scattering);
    const inClearBooth = handle.mediaAt({ x: 25, y: 1.5, z: 0 }, 0);
    assert.deepEqual(inClearBooth, []);
    const outsideWalls = handle.mediaAt({ x: 40, y: 1.5, z: 0 }, 0);
    assert.deepEqual(outsideWalls, []);
    assert.equal(handle.precipitationAt({ x: 21, y: 1.5, z: 0 }), null);
  });

  function makeStage(count: number) {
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
  }

  const NEAR_BOX = { min: { x: -2, y: -1, z: -2 }, max: { x: 12, y: 4, z: 2 } };

  test("selectShotOccurrences culls distant placements with the same reads at N and 2N", (): void => {
    const { stage: sN, draws: dN } = makeStage(20);
    const { stage: s2N, draws: d2N } = makeStage(40);
    let readsN = 0;
    let reads2N = 0;
    const beautyN = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [{ kind: "beauty", volume: NEAR_BOX }],
      provenBeautyHidden: new Set(["p-1"]),
      onCandidateRead: () => {
        ++readsN;
      },
    });
    const beauty2N = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: s2N,
      draws: d2N,
      passes: [{ kind: "beauty", volume: NEAR_BOX }],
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
  });

  test("selectShotOccurrences keeps placements covered by a shadow pass", (): void => {
    const { stage: sN, draws: dN } = makeStage(20);
    // Shadow pass overlapping p-1 MUST retain p-1 even though beauty-only cover hid it!
    const withShadow = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [
        { kind: "beauty", volume: NEAR_BOX },
        { kind: "shadow", volume: NEAR_BOX },
      ],
      provenBeautyHidden: new Set(["p-1"]),
    });
    assert.equal(withShadow.keptIds.has("p-1"), true);
  });

  test("selectShotOccurrences keeps every placement for an unbounded panoramic pass", (): void => {
    const { stage: sN, draws: dN } = makeStage(20);
    const panoramic = AutoMovieFilmPresentation.selectShotOccurrences({
      stage: sN,
      draws: dN,
      passes: [{ kind: "panoramic", volume: null }],
    });
    assert.equal(panoramic.placements.length, 20);
  });

  function prepareWall() {
    const compiledWalls: string[] = [];
    const decl: IAutoMovieEnvironmentDeclaration = {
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
            finish: { color: "#eeeeee", material: "plaster", roughness: 0.8 },
            levels: [
              {
                id: "ground",
                height: 3,
                rooms: [
                  { id: "room-a", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } },
                  { id: "room-b", outline: { type: "rectangle", x: 6, z: 0, width: 4, depth: 4 } },
                ],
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
                    wall: { from: "room-a", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
                    along: { align: "start", own: "center", offset: 4.5 },
                    sill: 0,
                    fill: { type: "void", width: 1, height: 2 },
                  },
                ],
              },
            ],
          },
        },
      ],
    };

    const handle = AutoMovieFilmPresentation.prepareWallReleases({
      environment: wallEnvironment(),
      source: decl,
      onWallCompiled: (id) => compiledWalls.push(id),
    });
    assert.ok(handle !== null);
    return { handle, compiledWalls, expectedWallId: "wall-env/hall/ground/walls/2" };
  }

  test("prepareWallReleases compiles only the wall with releases", (): void => {
    const { compiledWalls, expectedWallId } = prepareWall();
    // Sibling wall without releases is never compiled.
    assert.deepEqual(compiledWalls, [expectedWallId]);
  });

  test("prepareWallReleases refuses a crossing release naming both ids", (): void => {
    const { handle } = prepareWall();
    // Crossing release refused naming both ids.
    assert.ok(
      handle.faults.some((m) => m.includes("bad-cross") && m.includes("door-1")),
      `faults=${JSON.stringify(handle.faults)}`,
    );
  });

  test("prepareWallReleases hands a timed wall over at its release second", (): void => {
    const { handle, expectedWallId } = prepareWall();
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

  function preparePopulation(second: number) {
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

    return AutoMovieFilmPresentation.preparePlacePopulation({
      design,
      second,
      resolveAnchor: (path) => anchors.get(path.join("/")) ?? null,
      sampleGround: (pt) => ({
        height: 1.25 + pt.x * 0.1,
        normal: { x: 0, y: 1, z: 0 },
        material: null,
        spaceId: "auditorium",
      }),
    });
  }

  test("preparePlacePopulation binds seats and ground and excludes clear areas", (): void => {
    const at0 = preparePopulation(0.5);
    // Before hero handoff: slots 0, 1, 2 placed on grounded seats; aisle excluded by clearAreas.
    assert.deepEqual(at0.members.map((m) => m.key), [
      "auditorium/seat-0",
      "auditorium/seat-1",
      "auditorium/seat-2",
    ]);
    assert.equal(at0.members[1]!.position.y, 1.45);
    assert.deepEqual(at0.excludedSites, ["auditorium/aisle"]);
  });

  test("preparePlacePopulation suppresses a hero slot during the handoff", (): void => {
    const at2 = preparePopulation(2.0);
    assert.deepEqual(at2.members.map((m) => m.key), [
      "auditorium/seat-1",
      "auditorium/seat-2",
    ]);
    assert.deepEqual(at2.omittedHeroes, [{ slot: 0, actor: "lead" }]);
  });

  test("preparePlacePopulation keeps per-key seeds across the handoff", (): void => {
    const at0 = preparePopulation(0.5);
    const at2 = preparePopulation(2.0);
    assert.equal(at2.members[0]!.seed, at0.members[1]!.seed);
    assert.equal(at2.members[1]!.seed, at0.members[2]!.seed);
  });

  test("public AutoMovieFilmPresentation.prepareCrossingRoute reaches joinEnvironmentLinks over half-open intervals", (): void => {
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

  test("uses the staging clock for a trimmed set", (): void => {
    // Set switches at staging seconds 1 and 2; shot is trimmed to [1.5, 2.5].
    // Must begin in the second state ("mid") and switch to "late" at local 0.5 s (staging 2.0 s),
    // preserving root `openings` and using staging clock for water wave troughs too!
    const compiledOpeningsSeen: number[] = [];
    const compiledChoicesSeen: string[] = [];
    const underwaterMedium = { scattering: 0.25, absorption: 0.4, anisotropy: 0.6 };
    // Zero-phase Gerstner wave at origin: T = 2 s, L = 9.80665 * 2 / pi, A = 0.1 m.
    // At t = 0: crest (+0.1 m -> camera at y = 0.05 is UNDERWATER);
    // At t = 1: trough (-0.1 m -> camera at y = 0.05 is ABOVE WATER, medium = [])!
    const waveLength = (9.80665 * 2) / Math.PI;
    const baseEnvDecl = {
      type: "environment",
      id: "set-8919",
      choices: { phase: "early" },
      openings: [{ id: "root-arch", host: ["wall"], outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 } }],
      entries: [
        {
          id: "sea",
          type: "place",
          content: {
            type: "terrain",
            water: [
              {
                id: "wave",
                height: 0,
                depth: 4,
                outline: { type: "rectangle", x: -10, z: -10, width: 20, depth: 20 },
                grade: { slope: 1 },
                finish: { material: "water" },
                medium: underwaterMedium,
                waves: {
                  type: "gerstner",
                  level: 0,
                  waves: [
                    { length: waveLength, amplitude: 0.1, steepness: 0, direction: { x: 1, z: 0 }, phase: 0 },
                  ],
                },
              },
            ],
          },
        },
      ],
    };

    const baseMotion = {
      ...postMotion({ x: 0, y: 0.5, z: -4 }, { x: 0, y: 0, z: 0 }),
      interval: { start: 0, end: 4 },
      environmentStates: [
        { from: 0, choices: { '["set-8919"]': { phase: "early" } } },
        { from: 1, choices: { '["set-8919"]': { phase: "mid" } } },
        { from: 2, choices: { '["set-8919"]': { phase: "late" } } },
      ],
    };

    const buildFilm = (
      trimStart: number,
      trimDuration: number,
      playbackRate: number = 1,
      plays: number = 1,
      motion: typeof baseMotion | IAutoMovieStagedMotion = baseMotion,
    ) => {
      const members: readonly object[] = [
        baseEnvDecl,
        {
          type: "staging",
          id: "stage",
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          bodies: [{ id: "post", rig: { type: "rig", id: "post" } }],
        },
        {
          type: "scene",
          id: "yard",
          name: null,
          environment: { type: "reference", target: "environment", id: "set-8919" },
          staging: { type: "reference", target: "staging", id: "stage" },
        },
        {
          type: "shot",
          id: "shot-trim",
          name: null,
          scene: { type: "reference", target: "scene", id: "yard" },
          source: {
            start: { type: "second", seconds: trimStart },
            end: { type: "second", seconds: trimStart + trimDuration },
          },
          lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
          focus: { type: "distance", metres: 4 },
          exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
          clearance: { type: "refuse", radius: 0.1 },
          solve: { type: "track" },
          lightSet: null,
          subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
          placement: {
            type: "fixed",
            frame: { position: { x: 0, y: 0.05, z: 0 }, rotation: IDENTITY_ROT },
          },
        },
        {
          type: "sequence",
          id: "edit",
          name: null,
          rate: { numerator: 24, denominator: 1 },
          entries: Array.from({ length: plays }, (_, i) => ({
            type: "play",
            id: "play-" + (i + 1),
            shot: { type: "reference", target: "shot", id: "shot-trim" },
            trim: { type: "seconds", start: 0, duration: trimDuration },
            playbackRate,
            transition: null,
            continuity: [],
          })),
        },
      ];
      const registry: IAutoMovieCompilerRegistry = {
        register(def) {
          return (ctx, key) => def.execute(ctx, key);
        },
      };
      const bind = AutoMovieFilmOperations.install(registry);
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => `sha256:8919:${trimStart}:${playbackRate}`,
        size: () => 0,
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length
            ? undefined
            : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
          return found
            ? ({ id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
            : undefined;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };
      const request: IAutoMovieCompilerRequest = {
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        environment: {
          compile: (arg: unknown) => {
            const decl = arg as Partial<IAutoMovieEnvironmentDeclaration> & { readonly id?: string };
            const phase = decl.choices?.phase ?? "early";
            if (decl.type === "environment") {
              compiledChoicesSeen.push(phase);
              compiledOpeningsSeen.push(decl.openings?.length ?? 0);
            }
            return {
              success: true as const,
              value: { id: `set-${phase}`, key: `k-${phase}`, spaces: [], placements: [] },
            };
          },
          display: (env: IAutoMovieCompiledEnvironment) => ({
            success: true as const,
            value: [{ placement: `draw-${env.id}`, model: { id: env.id } }],
          }),
          instances: () => ({ success: true as const, value: [] }),
          lights: (env: IAutoMovieCompiledEnvironment) => ({
            success: true as const,
            value: {
              image: null,
              lights: [
                {
                  light: {
                    id: `light-${env.id}`,
                    type: "point",
                    color: { r: 1, g: 1, b: 1, a: 1, hex: null },
                    intensity: 10,
                    transform: { translation: { x: 0, y: 2, z: 0 }, rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 } },
                    range: 10,
                    castShadow: false,
                  },
                  practical: null,
                  channels: [],
                },
              ],
            },
          }),
          lightSets: () => ({ success: true as const, value: [] }),
          collisionWorld: () => ({ success: true as const, value: { key: "k", anchored: [], movable: [] } }),
          anchor: () => ({ success: false as const, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        motion: {} as IAutoMovieCompilerMotion,
        staging: {
          compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
        } as unknown as IAutoMovieCompilerRequest["staging"],
        with: () => request,
        run: (_s, ev) => ev(context) as never,
      };
      const prod = bind(request).prepare("edit");
      assert.ok(prod.success);
      return prod.value;
    };

    // 1) Trimmed [1.5, 2.5]: local 0 s = staging 1.5 s -> "mid"; local 0.5 s right -> "late"; left -> "mid"!
    const trimmed = buildFilm(1.5, 1.0);
    assert.ok(compiledOpeningsSeen.length >= 3 && compiledOpeningsSeen.every((n) => n === 1));
    const atLocal0 = trimmed.read(0);
    const atCutLeft = trimmed.present(0.5, "left");
    const atCutRight = trimmed.present(0.5, "right");
    const atReverse0 = trimmed.read(0);
    assert.ok(atLocal0.success && atCutLeft.success && atCutRight.success && atReverse0.success);
    assert.ok(atLocal0.value.picture.type === "play" && atCutLeft.value.picture.type === "play" && atCutRight.value.picture.type === "play" && atReverse0.value.picture.type === "play");
    assert.equal(atLocal0.value.picture.view.environment?.id, "set-mid");
    assert.equal(atLocal0.value.picture.view.draws[0]!.placement, "draw-set-mid");
    assert.equal(atLocal0.value.picture.view.lighting?.lights[0]!.light.id, "light-set-mid");
    assert.equal(atCutLeft.value.picture.view.environment?.id, "set-mid");
    assert.equal(atCutRight.value.picture.view.environment?.id, "set-late");
    assert.equal(atCutRight.value.picture.view.draws[0]!.placement, "draw-set-late");
    assert.equal(atCutRight.value.picture.view.lighting?.lights[0]!.light.id, "light-set-late");
    assert.equal(atReverse0.value.picture.view.environment?.id, "set-mid");

    // 2) Double-speed [1.5, 2.5] at playbackRate 2 switches at production 0.25 s (local 0.5 s = staging 2.0 s).
    const fast = buildFilm(1.5, 1.0, 2);
    const fastBefore = fast.read(0.1);
    const fastAfter = fast.read(0.3);
    assert.ok(fastBefore.success && fastAfter.success && fastBefore.value.picture.type === "play" && fastAfter.value.picture.type === "play");
    assert.equal(fastBefore.value.picture.view.environment?.id, "set-mid");
    assert.equal(fastAfter.value.picture.view.environment?.id, "set-late");

    // 3) Wave clock control: staging second 1 on untrimmed [0, 3] vs local second 0 on trimmed [1, 3]
    //    must report IDENTICAL trough water media, and reverse seek to t=0 restores crest underwater medium!
    const untrimmed = buildFilm(0, 3);
    const trimmedAt1 = buildFilm(1, 2);
    const uAt0 = untrimmed.read(0);
    const uAt1 = untrimmed.read(1);
    const tAt0 = trimmedAt1.read(0);
    const uBack0 = untrimmed.read(0);
    assert.ok(uAt0.success && uAt1.success && tAt0.success && uBack0.success);
    assert.ok(uAt0.value.picture.type === "play" && uAt1.value.picture.type === "play" && tAt0.value.picture.type === "play" && uBack0.value.picture.type === "play");
    assert.deepEqual(uAt1.value.picture.view.media, tAt0.value.picture.view.media);
    assert.deepEqual(uAt0.value.picture.view.media, [underwaterMedium]);
    assert.deepEqual(uBack0.value.picture.view.media, [underwaterMedium]);

    for (const plays of [8, 16]) {
      const rows = 4 * plays;
      const motion: IAutoMovieStagedMotion = {
        ...baseMotion,
        environmentStates: Array.from({ length: rows }, (_, i) => ({
          from: i / rows,
          choices: { '["set-8919"]': { phase: i % 2 ? "late" : "early" } },
        })),
      };
      const read = (production: ReturnType<typeof buildFilm>, offset: number) =>
        [1, 0, 3, 2].map((index) => {
          const result = production.read(offset + index / rows);
          assert.ok(result.success && result.value.picture.type === "play");
          const { environment, draws, lighting } = result.value.picture.view;
          return [environment?.id, draws[0]!.placement, lighting?.lights[0]!.light.id, result.warnings];
        });
      compiledChoicesSeen.length = 0;
      const shared = buildFilm(0, 1, 1, plays, motion);
      const samples = Array.from({ length: plays }, (_, i) => read(shared, i));
      assert.deepEqual(compiledChoicesSeen, ["early", "late"]);
      compiledChoicesSeen.length = 0;
      for (const sample of samples) {
        assert.deepEqual(sample, read(buildFilm(0, 1, 1, 1, motion), 0));
        assert.deepEqual(sample.map((row) => row[0]), ["set-late", "set-early", "set-late", "set-early"]);
      }
      assert.equal(compiledChoicesSeen.length, 2 * plays);
    }
  });

  test("samples scene sky and nested media in the active set", (): void => {
    // 1) Nested pool inside `Site.terrain` with empty root `entries: []` + turned nested pool
    //    + choice-disabled region excluded + covered precipitation = null!
    const poolMedium = { scattering: 0.2, absorption: 0.3, anisotropy: 0.5 };
    const disabledFog = { scattering: 0.9, absorption: 0.1, anisotropy: 0.1 };
    const activeSmoke = { scattering: 0.05, absorption: 0.02, anisotropy: 0.3 };
    const nestedDecl = {
      type: "environment",
      id: "nested-site",
      northBearingDeg: 90,
      choices: { mode: "dry" },
      entries: [],
      space: {
        type: "space",
        id: "root",
        places: [],
        children: [
          {
            name: "Site",
            // Turned +90 deg around Y: local +X (pool at x in [2, 6], z in [-2, 2]) rotates to world -Z (z in [-6, -2], x in [-2, 2])!
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
            space: {
              type: "space",
              id: "site-space",
              places: [],
              layout: {
                type: "environment",
                id: "site-layout",
                entries: [
                  {
                    id: "terrain",
                    type: "place",
                    content: {
                      type: "terrain",
                      water: [
                        {
                          id: "pool",
                          height: 2,
                          depth: 4,
                          outline: { type: "rectangle", x: 2, z: -2, width: 4, depth: 4 },
                          grade: { slope: 1 },
                          finish: { material: "water" },
                          medium: poolMedium,
                        },
                      ],
                    },
                  },
                  {
                    id: "disabled-mist",
                    type: "place",
                    when: { axis: "mode", option: "foggy" },
                    content: {
                      type: "enclosed",
                      extrude: { outline: { type: "rectangle", x: -5, z: -5, width: 10, depth: 10 }, base: 0, height: 4 },
                      air: { medium: disabledFog, covered: true },
                    },
                  },
                  {
                    id: "covered-hall",
                    type: "place",
                    content: {
                      type: "enclosed",
                      extrude: { outline: { type: "rectangle", x: -8, z: -2, width: 4, depth: 4 }, base: 0, height: 4 },
                      air: {
                        medium: activeSmoke,
                        covered: true,
                        precipitation: { density: 40, sizeMeters: 0.002, speedMetersPerSecond: 5 },
                      },
                    },
                  },
                ],
              },
            },
          },
        ],
      },
    } as unknown as IAutoMovieEnvironmentDeclaration;

    const envMedia = AutoMovieFilmPresentation.prepareEnvironmentMedia(nestedDecl);
    assert.ok(envMedia !== null);
    // Turned pool occupies world x in [-2, 2], z in [-6, -2]: submerged at (0, 1, -4), dry at unrotated (4, 1, 0)!
    assert.deepEqual(envMedia.mediaAt({ x: 0, y: 1, z: -4 }, 0), [poolMedium]);
    assert.deepEqual(envMedia.mediaAt({ x: 4, y: 1, z: 0 }, 0), []);
    // Disabled `when: { axis: "mode", option: "foggy" }` region contributes nothing; covered hall suppresses precipitation.
    assert.equal(envMedia.precipitationAt({ x: 0, y: 1, z: 6 }), null);

    // 2) Active shot carries scene sky (north 0 deg -> +Z, 90 deg -> +X, incident -Z) and scene media
    //    (visibility 100 m -> exp(-100 * extinction) = 0.02, zero amount omitted, missing carrier reported beside valid medium)!
    const motion = postMotion({ x: 0, y: 1, z: -4 }, { x: 0, y: 0, z: 0 });
    const runSkyShot = (northBearingDeg: number) => {
      const sky: IAutoMovieSceneSky = { type: "angles", elevationDeg: 0, azimuthDeg: 0 };
      const sceneMedia: readonly IAutoMovieSceneMedium[] = [
        { id: "vis-100", optics: { type: "visibility", meters: 100, albedo: 0.8 }, anisotropy: 0.2, amount: 1 },
        { id: "zero-fog", optics: { type: "visibility", meters: 10 }, anisotropy: 0, amount: 0 },
        { id: "missing-carrier", optics: { type: "visibility", meters: 50 }, anisotropy: 0, amount: 1, carrier: "ghost" },
      ];
      const members: readonly object[] = [
        { type: "environment", id: "sky-env", northBearingDeg, entries: [] },
        { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, bodies: [{ id: "post", rig: { type: "rig", id: "post" } }] },
        { type: "scene", id: "yard", name: null, environment: { type: "reference", target: "environment", id: "sky-env" }, staging: { type: "reference", target: "staging", id: "stage" }, sky, media: sceneMedia },
        {
          type: "shot",
          id: "sh-sky",
          name: null,
          scene: { type: "reference", target: "scene", id: "yard" },
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 1 } },
          lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
          focus: { type: "distance", metres: 4 },
          exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
          clearance: { type: "refuse", radius: 0.1 },
          solve: { type: "track" },
          lightSet: null,
          subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
          placement: { type: "fixed", frame: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY_ROT } },
        },
        {
          type: "sequence",
          id: "edit",
          name: null,
          rate: { numerator: 1, denominator: 1 },
          entries: [{ type: "play", id: "play-1", shot: { type: "reference", target: "shot", id: "sh-sky" }, trim: { type: "seconds", start: 0, duration: 1 }, playbackRate: 1, transition: null, continuity: [] }],
        },
      ];
      const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => d.execute(c, k) };
      const bind = AutoMovieFilmOperations.install(registry);
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => `sha256:sky:${northBearingDeg}`,
        size: () => 0,
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length ? undefined : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
          return found ? ({ id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>) : undefined;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };
      const request: IAutoMovieCompilerRequest = {
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        environment: {
          compile: () => ({ success: true as const, value: { id: "sky-env", key: "k", spaces: [], placements: [] } }),
          display: () => ({ success: true as const, value: [] }),
          instances: () => ({ success: true as const, value: [] }),
          lights: () => ({ success: true as const, value: null }),
          lightSets: () => ({ success: true as const, value: [] }),
          collisionWorld: () => ({ success: true as const, value: { key: "k", anchored: [], movable: [] } }),
          anchor: () => ({ success: false as const, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        motion: {} as IAutoMovieCompilerMotion,
        staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) } as unknown as IAutoMovieCompilerRequest["staging"],
        with: () => request,
        run: (_s, ev) => ev(context) as never,
      };
      const prod = bind(request).prepare("edit");
      assert.ok(prod.success);
      const frame = prod.value.read(0);
      assert.ok(frame.success && frame.value.picture.type === "play");
      return { view: frame.value.picture.view, findings: frame.warnings ?? [] };
    };

    const atNorth0 = runSkyShot(0);
    const atNorth90 = runSkyShot(90);
    const sun0 = atNorth0.view.lighting!.lights[0]!.light;
    const sun90 = atNorth90.view.lighting!.lights[0]!.light;
    // Direction toward the sun (+Z rotated by light.transform.rotation): +Z at 0 deg, +X at 90 deg;
    // incident light (-Z rotated) points opposite (-Z at 0 deg, -X at 90 deg)!
    const toward0 = AutoMovieGeometryQuaternion.rotateVector(sun0.transform.rotation, { x: 0, y: 0, z: 1 });
    const incident0 = AutoMovieGeometryQuaternion.rotateVector(sun0.transform.rotation, { x: 0, y: 0, z: -1 });
    const toward90 = AutoMovieGeometryQuaternion.rotateVector(sun90.transform.rotation, { x: 0, y: 0, z: 1 });
    const incident90 = AutoMovieGeometryQuaternion.rotateVector(sun90.transform.rotation, { x: 0, y: 0, z: -1 });
    assert.ok(Math.abs(toward0.z - 1) < 1e-12 && Math.abs(incident0.z - -1) < 1e-12);
    assert.ok(Math.abs(toward90.x - 1) < 1e-12 && Math.abs(incident90.x - -1) < 1e-12);
    // Scene media: 100 m visibility gives exact 0.02 transmittance, zero-amount omitted, missing carrier reported!
    assert.equal(atNorth0.view.media?.length, 1);
    const ext = atNorth0.view.media![0]!.scattering + atNorth0.view.media![0]!.absorption;
    assert.ok(Math.abs(Math.exp(-100 * ext) - 0.02) < 1e-12);
    assert.ok(atNorth0.findings.some((f) => f.reason.includes("ghost")));
  });

  test("replaces a released piece exactly at its event", (): void => {
    // The 800 kg wall panel clears the door. The roof cut crosses the ridge.
    const buildingContent = {
      type: "building",
      wallThickness: 0.2,
      slabThickness: 0.2,
      finish: { color: "#eeeeee", material: "plaster", roughness: 0.8 },
      roofs: [{
        id: "gable",
        outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 },
        thickness: 0.2,
        slopes: { "-z": 0.5, "+z": 0.5 },
        releases: [{
          id: "bad-roof-cut",
          outline: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
        }],
      }],
      levels: [
        {
          id: "ground",
          height: 3,
          rooms: [{ id: "room-a", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }],
          walls: [
            {
              from: "room-a",
              to: null,
              edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
              releases: [
                {
                  id: "panel-800",
                  outline: [
                    { x: 0.5, y: 0.5 },
                    { x: 2.5, y: 0.5 },
                    { x: 2.5, y: 1.5 },
                    { x: 0.5, y: 1.5 },
                  ],
                  densityKgPerM3: 2000,
                },
              ],
            },
          ],
          openings: [
            {
              id: "door-east",
              kind: "door",
              wall: { from: "room-a", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
              along: { align: "start", own: "center", offset: 4.5 },
              sill: 0,
              fill: { type: "void", width: 1, height: 2 },
            },
          ],
        },
      ],
    } as const satisfies IAutoMovieEnvironmentBuilding;
    const nestedDecl: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "nested-release-env",
      entries: [],
      space: {
        type: "space",
        id: "root",
        places: [],
        children: [
          {
            name: "wing",
            frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] },
            space: {
              type: "space",
              id: "wing-space",
              places: [],
              layout: {
                type: "environment",
                id: "wing-layout",
                entries: [{ id: "hall", type: "place", content: buildingContent }],
              },
            },
          },
        ],
      },
    };

    const handle = AutoMovieFilmPresentation.prepareWallReleases({
      environment: wallEnvironment(),
      source: nestedDecl,
    });
    assert.ok(handle !== null);
    const wallId = "nested-release-env/wing/hall/ground/walls/2";
    assert.ok(handle.walls.has(wallId));
    assert.ok(handle.faults.some((m) =>
      m.includes("space/wing/layout/entries/hall/content/roofs/gable/releases/0/outline") &&
      m.includes("bad-roof-cut"),
    ), JSON.stringify(handle.faults));

    const stagedBodyShape = { id: "panel-body" } as unknown as IAutoMovieEnvironmentCollisionShape;
    const replacements = new Map([["panel-800", { from: 1.0, bodyShape: stagedBodyShape }]]);
    const before = handle.atInstant(wallId, 0.5, replacements)!;
    const atEvent = handle.atInstant(wallId, 1.0, replacements)!;
    const after = handle.atInstant(wallId, 1.5, replacements)!;
    const reverseBefore = handle.atInstant(wallId, 0.5, replacements)!;

    // Exact 2 x 1 x 0.2 x 2000 = 800 kg mass; intact wall before event; 1 piece + 1 opening + 1 obstacle at & after event!
    assert.ok(Math.abs(before.pieceMassKg - 800) < 1e-9);
    assert.ok(Math.abs(atEvent.pieceMassKg - 800) < 1e-9);
    assert.equal(before.hasInnerSeamFace, false);
    assert.equal(before.openPortals.length, 0);
    assert.equal(before.pieceObstacles.length, 1);
    assert.equal(atEvent.hasInnerSeamFace, true);
    assert.equal(atEvent.openPortals.length, 1);
    assert.equal(atEvent.pieceObstacles.length, 1);
    assert.strictEqual(atEvent.pieceObstacles[0], stagedBodyShape);
    assert.deepEqual(after.openPortals, atEvent.openPortals);
    assert.deepEqual(reverseBefore, before);
  });

  test("counts preparation before shot occurrence selection", (): void => {
    // 8 and 16 shots sharing one compiled stage with 8 and 16 distant houses:
    // Verify shared occurrence index cold-builds ONCE across all shots, skips distant draws,
    // skips display completely when 0 placements match, and admits a moved-in house as positive control!
    const runProductionScale = (count: number, moveOneIn: boolean, panoramicShadow: boolean, lightType = "directional") => {
      let displayCalls: number = 0;
      let compileCalls: number = 0;
      const placements = Array.from({ length: count }, (_, i) => {
        const x = moveOneIn && i === 0 ? 0 : 200 + i * 25;
        const z = moveOneIn && i === 0 ? -5 : 0;
        return {
          id: `house-${i}`,
          entryId: `house-${i}`,
          path: [`house-${i}`] as readonly [string, ...string[]],
          iterations: [],
          frame: { position: { x, y: 0, z }, rotation: IDENTITY_ROT },
          model: null,
          bounds: { min: { x: x - 2, y: 0, z: z - 2 }, max: { x: x + 2, y: 4, z: z + 2 } },
          anchored: true,
          anchoredParts: [],
        };
      });
      const motion = postMotion({ x: 0, y: 1, z: -5 }, { x: 0, y: 0, z: 0 });
      const shots = Array.from({ length: count }, (_, i) => ({
        type: "shot",
        id: `sh-${i}`,
        name: null,
        scene: { type: "reference", target: "scene", id: "yard" },
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 1 } },
        lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 30 },
        focus: { type: "distance", metres: 5 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 },
        solve: { type: "track" },
        lightSet: null,
        subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
        placement: { type: "fixed", frame: { position: { x: 0, y: 1.5, z: 0 }, rotation: IDENTITY_ROT } },
      }));
      const members: readonly object[] = [
        { type: "environment", id: "town", entries: [] },
        { type: "staging", id: "stage", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, bodies: [{ id: "post", rig: { type: "rig", id: "post" } }] },
        { type: "scene", id: "yard", name: null, environment: { type: "reference", target: "environment", id: "town" }, staging: { type: "reference", target: "staging", id: "stage" } },
        ...shots,
        {
          type: "sequence",
          id: "edit",
          name: null,
          rate: { numerator: 1, denominator: 1 },
          entries: shots.map((s, i) => ({
            type: "play",
            id: `p-${i}`,
            shot: { type: "reference", target: "shot", id: s.id },
            trim: { type: "seconds", start: 0, duration: 1 },
            playbackRate: 1,
            transition: null,
            continuity: [],
          })),
        },
      ];
      const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => d.execute(c, k) };
      const bind = AutoMovieFilmOperations.install(registry);
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => `sha256:8945:${count}:${moveOneIn}:${panoramicShadow}`,
        size: () => 0,
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length ? undefined : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
          return found ? ({ id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>) : undefined;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };
      const compiledStage: IAutoMovieCompiledEnvironment = {
        id: "town",
        key: `k-${count}`,
        spaces: [],
        placements,
      };
      const request: IAutoMovieCompilerRequest = {
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        environment: {
          compile: () => {
            ++compileCalls;
            return { success: true as const, value: compiledStage };
          },
          display: () => {
            ++displayCalls;
            return {
              success: true as const,
              value: placements.map((p) => ({ placement: p.id, model: { id: p.id } })),
            };
          },
          instances: () => ({ success: true as const, value: [] }),
          lights: () => ({
            success: true as const,
            value: panoramicShadow
              ? {
                  image: null,
                  lights: [
                    {
                      light: {
                        id: "sun",
                        type: lightType,
                        color: { r: 1, g: 1, b: 1, a: 1, hex: null },
                        intensity: 1,
                        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 } },
                        castShadow: true,
                      },
                      practical: null,
                      channels: [],
                    },
                  ],
                }
              : { image: null, lights: [] },
          }),
          lightSets: () => ({ success: true as const, value: [] }),
          collisionWorld: () => ({ success: true as const, value: { key: "k", anchored: [], movable: [] } }),
          anchor: () => ({ success: false as const, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        motion: {} as IAutoMovieCompilerMotion,
        staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) } as unknown as IAutoMovieCompilerRequest["staging"],
        with: () => request,
        run: (_s, ev) => ev(context) as never,
      };
      const prod = bind(request).prepare("edit");
      assert.ok(prod.success);
      const first = prod.value.read(0);
      assert.ok(first.success && first.value.picture.type === "play");
      return {
        compileCalls,
        displayCalls,
        drawnCount: first.value.picture.view.draws.length,
        drawnIds: first.value.picture.view.draws.map((d) => d.placement),
      };
    };

    for (const count of [8, 16]) {
      // All houses distant (x >= 200, camera far = 30): 0 draws published and 0 display calls!
      const allDistant = runProductionScale(count, false, false);
      assert.equal(allDistant.compileCalls, 1);
      assert.equal(allDistant.displayCalls, 0);
      assert.equal(allDistant.drawnCount, 0);

      // Positive control: moving house-0 into view (z = -5) materializes display ONCE across all N shots and draws only house-0!
      const oneNear = runProductionScale(count, true, false);
      assert.equal(oneNear.compileCalls, 1);
      assert.equal(oneNear.displayCalls, 1);
      assert.deepEqual(oneNear.drawnIds, ["house-0"]);

      // Shadow-casting directional light retains all N houses conservatively!
      const withShadow = runProductionScale(count, false, true);
      assert.equal(withShadow.displayCalls, 1);
      assert.equal(withShadow.drawnCount, count);
      for (const type of ["point", "spot"]) {
        const local = runProductionScale(count, false, true, type);
        assert.equal(local.displayCalls, 1);
        assert.deepEqual(local.drawnIds, Array.from({ length: count }, (_, i) => "house-" + i));
      }
    }
  });

  test("bounds state boundary visits on reverse seeks", (): void => {
    const linearOracle = <T extends { readonly from: number }>(
      spans: readonly T[],
      second: number,
      side?: "left" | "right",
    ): { readonly hit: T | null; readonly visits: number } => {
      let chosen: T | null = null;
      let visits: number = 0;
      for (let i: number = 0; i < spans.length; ++i) {
        ++visits;
        const entry = spans[i]!;
        if (side === "left" ? entry.from < second : entry.from <= second) {
          chosen = entry;
        } else {
          break;
        }
      }
      return { hit: chosen, visits };
    };

    for (const count of [8, 16]) {
      const spans = Array.from({ length: count }, (_, i) => ({ from: i + 1, id: `s-${i}` }));
      let binaryVisits: number = 0;
      let linearVisits: number = 0;
      // Reverse seeks near the end of all N spans:
      for (let i: number = count - 1; i >= 0; --i) {
        const q = count - 0.25 - i * 0.01;
        const got = resolveTimedSpanAt(spans, q, "right", () => {
          ++binaryVisits;
        });
        const expected = linearOracle(spans, q, "right");
        linearVisits += expected.visits;
        assert.strictEqual(got, expected.hit);
      }
      // Linear visits N*N (64 / 256); binary search stays strictly O(N log N)!
      assert.ok(binaryVisits <= count * 5, `count=${count} binaryVisits=${binaryVisits}`);
      assert.ok(binaryVisits < linearVisits, `binary=${binaryVisits} linear=${linearVisits}`);
    }

    // Exact ties, left vs right limits, initial fallback before first span, shift and undo!
    const tied = [
      { from: 1, id: "a" },
      { from: 2, id: "b1" },
      { from: 2, id: "b2" },
      { from: 4, id: "c" },
    ];
    for (const q of [0, 0.99, 1, 1.5, 2, 3.5, 4, 5]) {
      for (const side of ["left", "right"] as const) {
        assert.strictEqual(
          resolveTimedSpanAt(tied, q, side),
          linearOracle(tied, q, side).hit,
          `mismatch at q=${q} side=${side}`,
        );
      }
    }
    assert.equal(resolveTimedSpanAt(tied, 0.5, "right"), null);
    assert.equal(resolveTimedSpanAt(tied, 1, "left"), null);
    assert.equal(resolveTimedSpanAt(tied, 2, "right")?.id, "b2");
    assert.equal(resolveTimedSpanAt(tied, 2, "left")?.id, "a");
  });

  test("aligns Film water media with registered occurrence yaw, displacement, nonzero levels and literal segments", (): void => {
    const pondMedium = { scattering: 0.25, absorption: 0.4, anisotropy: 0.6 };
    const seaMedium = { scattering: 0.15, absorption: 0.5, anisotropy: 0.7 };
    const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const gravity: number = 9.81;

    // 1) Steep Gerstner wave with nonzero `waves.level` (0.75 m) and steepness 0.6:
    //    At local (x = 0, z = 0, t = 0) with phase = 90 deg, undisplaced cosine is 0,
    //    whereas Eulerian horizontal displacement shifts the surface significantly!
    const steepWaves = {
      type: "gerstner" as const,
      level: 0.75,
      waves: [
        {
          direction: { x: 1, y: 0, z: 0 },
          length: 4,
          amplitude: 0.4,
          steepness: 0.6,
          phase: 90,
        },
      ],
    };
    const physicsGerstner = AutoMoviePhysicsFluidWaves.prepare(steepWaves, gravity);
    assert.ok(physicsGerstner.success);
    const displacedLocalOrigin = physicsGerstner.value.at(0, 0, 0).height;
    // Verify the test witness truly separates displaced Physics height from undisplaced (0.75 + 0 = 0.75)!
    assert.ok(
      Math.abs(displacedLocalOrigin - 0.75) > 0.08,
      `expected steep Gerstner displacement shift at (0,0,0), got ${displacedLocalOrigin}`,
    );

    // 2) Elevated (+10 m), yawed (+90 deg CCW -> local +X points world -Z) repeated grid
    //    with literal slash key "one/two" vs "other" (offset +40 m along +X), inactive "dry"
    //    sibling entry, and a polygon island hole inside the pond!
    const makeHarborDecl = (
      pickChoice: "dry" | "wet",
      wavesOverride: typeof steepWaves | {
        readonly type: "sea";
        readonly seed: string;
        readonly level: number;
        readonly wind: { readonly x: number; readonly y: number; readonly z: number };
        readonly shortest: number;
        readonly count: number;
        readonly choppiness: number;
      } | {
        readonly type: "gerstner";
        readonly level: number;
        readonly waves: readonly {
          readonly direction: { readonly x: number; readonly y: number; readonly z: number };
          readonly length: number;
          readonly amplitude: number;
          readonly steepness: number;
          readonly phase: number;
        }[];
      } = steepWaves,
      unbounded: boolean = false,
    ): IAutoMovieEnvironmentDeclaration =>
      ({
        type: "environment",
        id: "harbor",
        entries: [],
        space: {
          type: "space",
          id: "bays",
          places: [],
          children: [
            {
              name: "piers",
              repeat: {
                keys: ["one/two", "other"],
                relation: { type: "grid", columns: 2, stepX: 40, stepZ: 40 },
              },
              space: {
                type: "space",
                id: "bay",
                places: [],
                layout: {
                  type: "environment",
                  id: "bay-layout",
                  axes: { pick: ["dry", "wet"] },
                  choices: { pick: pickChoice },
                  entries: [
                    {
                      id: "basin",
                      type: "place",
                      when: { axis: "pick", option: "dry" },
                      place: { offset: { x: 0, y: -20, z: 0 } },
                      content: {
                        type: "terrain",
                        water: [
                          {
                            id: "pond",
                            height: 2,
                            depth: 1.5,
                            outline: { type: "rectangle", x: -10, z: -10, width: 20, depth: 20 },
                            grade: { cut: 1, fill: 1 },
                            finish: { material: "water" },
                            medium: seaMedium,
                          },
                        ],
                      },
                    },
                    {
                      id: "basin",
                      type: "place",
                      when: { axis: "pick", option: "wet" },
                      place: { offset: { x: 0, y: 10, z: 0 }, turn: quarter },
                      content: {
                        type: "terrain",
                        water: [
                          {
                            id: "pond",
                            height: 2,
                            depth: 1.5,
                            unbounded,
                            outline: {
                              type: "polygon",
                              vertices: [
                                { x: -10, z: -10 },
                                { x: 10, z: -10 },
                                { x: 10, z: 10 },
                                { x: -10, z: 10 },
                              ],
                              holes: [
                                [
                                  { x: 4, z: -1 },
                                  { x: 6, z: -1 },
                                  { x: 6, z: 1 },
                                  { x: 4, z: 1 },
                                ],
                              ],
                            },
                            grade: { cut: 1, fill: 1 },
                            finish: { material: "water" },
                            medium: pondMedium,
                            waves: wavesOverride,
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
      }) as unknown as IAutoMovieEnvironmentDeclaration;

    // 3) Full Film `prepare("edit")` consumer: uses selected environment, registered
    //    `stage.placements` occurrence frames, staging gravity, and staged fluid `water.level`
    //    shift targeting literal slash path `["piers", "one/two", "basin", "water", "pond"]`
    //    (leaving `"other"` unshifted and ignoring an unrelated environment's fluid law)!
    const runFilmWaterShot = (opts: {
      readonly decl: IAutoMovieEnvironmentDeclaration;
      readonly cameraPos: { readonly x: number; readonly y: number; readonly z: number };
      readonly stagedLevelShift?: number;
      readonly placementOverrides?: readonly {
        readonly id: string;
        readonly path: readonly [string, ...string[]];
        readonly frame: IAutoMovieRigidTransform;
      }[];
    }) => {
      const motion = postMotion({ x: 0, y: 12, z: -10 }, { x: 0, y: 0, z: 0 });
      const statements: object[] = [
        // Unrelated environment fluid law must never affect "harbor".
        {
          type: "influence",
          law: {
            type: "fluid",
            on: { type: "all" },
            surface: { type: "world" },
            bounded: true,
            density: 1000,
            viscosity: 0.001,
            flow: { x: 0, y: 0, z: 0 },
            water: {
              environment: "other-env",
              path: ["piers", "one/two", "basin", "water", "pond"],
              level: 100,
            },
          },
        },
      ];
      if (opts.stagedLevelShift !== undefined) {
        statements.push({
          type: "influence",
          law: {
            type: "fluid",
            on: { type: "all" },
            surface: { type: "world" },
            bounded: true,
            density: 1000,
            viscosity: 0.001,
            flow: { x: 0, y: 0, z: 0 },
            water: {
              environment: "harbor",
              path: ["piers", "one/two", "basin", "water", "pond"],
              level: opts.stagedLevelShift,
            },
          },
        });
      }
      const members: readonly object[] = [
        opts.decl,
        {
          type: "staging",
          id: "water-stage",
          gravity: { x: 0, y: -gravity, z: 0 },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          bodies: [{ id: "post", rig: { type: "rig", id: "post" } }],
          statements,
        },
        {
          type: "scene",
          id: "harbor-scene",
          name: null,
          environment: { type: "reference", target: "environment", id: "harbor" },
          staging: { type: "reference", target: "staging", id: "water-stage" },
        },
        {
          type: "shot",
          id: "sh-water",
          name: null,
          scene: { type: "reference", target: "scene", id: "harbor-scene" },
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
          lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
          focus: { type: "distance", metres: 5 },
          exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
          clearance: { type: "refuse", radius: 0.1 },
          solve: { type: "track" },
          lightSet: null,
          subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
          placement: { type: "fixed", frame: { position: opts.cameraPos, rotation: IDENTITY_ROT } },
        },
        {
          type: "sequence",
          id: "edit",
          name: "Water",
          rate: { numerator: 24, denominator: 1 },
          entries: [{ type: "play", id: "play-water", shot: { type: "reference", target: "shot", id: "sh-water" }, trim: { type: "seconds", start: 0, duration: 2 }, playbackRate: 1, transition: null, continuity: [] }],
        },
      ];
      const byTarget = new Map<string, Map<string, Record<string, unknown>>>();
      for (const m of members) {
        const rec = m as Record<string, unknown>;
        const target = String(rec.type);
        let bucket = byTarget.get(target);
        if (!bucket) byTarget.set(target, (bucket = new Map()));
        bucket.set(String(rec.id), rec);
      }
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => "sha256:8930-water",
        size: () => 0,
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          if (scope.length > 0) return undefined;
          const rec = byTarget.get(target)?.get(id);
          if (!rec) return undefined;
          return {
            id,
            field(name: string) {
              return { value: rec[name] };
            },
          } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>;
        },
        index(target: string) {
          return [...(byTarget.get(target)?.keys() ?? [])].map((id) => ({
            id,
            scope: [],
          })) as unknown as ReturnType<IAutoMovieCompilerQueryContext["index"]>;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };

      const registry: IAutoMovieCompilerRegistry = {
        register(def) {
          return (ctx, key) => def.execute(ctx, key);
        },
      };
      const compiledEnv: IAutoMovieCompiledEnvironment = {
        id: "harbor",
        scope: [],
        key: "harbor-key",
        placements: (opts.placementOverrides ?? [
          {
            id: "one-two-basin",
            path: ["piers", "one/two", "basin"] as const,
            frame: { position: { x: 0, y: 10, z: 0 }, rotation: quarter },
          },
          {
            id: "other-basin",
            path: ["piers", "other", "basin"] as const,
            frame: { position: { x: 40, y: 10, z: 0 }, rotation: quarter },
          },
        ]).map((p) => ({
          ...p,
          entryId: "basin",
          iterations: [],
          model: null,
          bounds: null,
          anchored: true,
          anchoredParts: [],
        })),
        spaces: [],
      };
      const req: IAutoMovieCompilerRequest = {
        run: (_s, ev) => ev(context) as never,
        with: () => req,
        environment: {
          compile: () => ({ success: true, value: compiledEnv }),
          display: () => ({ success: true, value: [] }),
          instances: () => ({ success: true, value: [] }),
          collisionWorld: () => ({ success: true, value: { key: "harbor-key", anchored: [], movable: [] } }),
          lights: () => ({ success: true, value: null }),
          lightSets: () => ({ success: true, value: [] }),
          anchors: () => ({ success: true, value: [] }),
          anchor: () => ({ success: false, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        staging: {
          compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
        } as unknown as IAutoMovieCompilerRequest["staging"],
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        motion: {} as unknown as IAutoMovieCompilerMotion,
      };
      const film = AutoMovieFilmOperations.install(registry)(req);
      const prepared = film.prepare("edit");
      const read = prepared.value?.read(0);
      return { prepared, read };
    };

    const restLevel: number = 12; // frame.position.y (10) + water.height (2)
    // A) Elevated +10 m basin with nonzero `waves.level` (0.75) + Gerstner displacement at local (0, 0):
    //    World surface Y = restLevel + displacedLocalOrigin (~12.90 m, NOT 12.0 m and NOT 12.75 m!).
    const expectedSurfaceAtOrigin: number = restLevel + displacedLocalOrigin;
    const midBetweenUndisplacedAndDisplaced: number = (12.75 + expectedSurfaceAtOrigin) * 0.5;
    const expectUnderwaterAtMid: boolean = midBetweenUndisplacedAndDisplaced < expectedSurfaceAtOrigin;
    const midShot = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: midBetweenUndisplacedAndDisplaced, z: 0 },
    });
    assert.ok(midShot.prepared.success && midShot.read?.success && midShot.read.value.picture.type === "play");
    assert.deepEqual(
      midShot.read.value.picture.view.media,
      expectUnderwaterAtMid ? [pondMedium] : [],
    );

    // B) Yaw parity (+90 deg CCW rotates local +X to world -Z):
    //    At world (0, y, -1.0), local = (+1.0, 0), whereas unrotated world (0, y, -1.0) had localX = 0!
    const expectedYawedHeight: number = restLevel + physicsGerstner.value.at(1.0, 0, 0).height;
    assert.ok(
      Math.abs(expectedYawedHeight - expectedSurfaceAtOrigin) > 0.2,
      `expected yawed wave height at (0,-1) to differ from (0,0): ${expectedYawedHeight} vs ${expectedSurfaceAtOrigin}`,
    );
    const belowYawed = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: expectedYawedHeight - 0.05, z: -1.0 },
    });
    const aboveYawed = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: expectedYawedHeight + 0.05, z: -1.0 },
    });
    assert.ok(belowYawed.read?.success && belowYawed.read.value.picture.type === "play");
    assert.ok(aboveYawed.read?.success && aboveYawed.read.value.picture.type === "play");
    assert.deepEqual(belowYawed.read.value.picture.view.media, [pondMedium]);
    assert.deepEqual(aboveYawed.read.value.picture.view.media, []);

    // C) Fixed bed stays at restLevel - depth = 10.5 m even with nonzero waves.level = +0.75 m:
    const belowBed = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: 10.2, z: 0 },
    });
    assert.ok(belowBed.read?.success && belowBed.read.value.picture.type === "play");
    assert.deepEqual(belowBed.read.value.picture.view.media, []);

    // D) Polygon island hole at local x in [4, 6], z in [-1, 1] -> world x in [-1, 1], z in [-6, -4]:
    const onIsland = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: 11.5, z: -5 },
    });
    assert.ok(onIsland.read?.success && onIsland.read.value.picture.type === "play");
    assert.deepEqual(onIsland.read.value.picture.view.media, []);

    // E) Repeated grid member "other" at x = 40 (and staged level shift targeting literal
    //    slash path `["piers", "one/two", "basin", "water", "pond"]` shifts ONLY "one/two",
    //    NOT "other", and undo restores the exact prior surface!):
    const shiftedOneTwo = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: expectedSurfaceAtOrigin + 0.25, z: 0 },
      stagedLevelShift: 0.5,
    });
    const unshiftedOther = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 40, y: expectedSurfaceAtOrigin + 0.25, z: 0 },
      stagedLevelShift: 0.5,
    });
    const otherUnderwater = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 40, y: expectedSurfaceAtOrigin - 0.1, z: 0 },
      stagedLevelShift: 0.5,
    });
    const undoneOneTwo = runFilmWaterShot({
      decl: makeHarborDecl("wet"),
      cameraPos: { x: 0, y: expectedSurfaceAtOrigin + 0.25, z: 0 },
    });
    assert.ok(shiftedOneTwo.read?.success && shiftedOneTwo.read.value.picture.type === "play");
    assert.ok(unshiftedOther.read?.success && unshiftedOther.read.value.picture.type === "play");
    assert.ok(otherUnderwater.read?.success && otherUnderwater.read.value.picture.type === "play");
    assert.ok(undoneOneTwo.read?.success && undoneOneTwo.read.value.picture.type === "play");
    assert.deepEqual(shiftedOneTwo.read.value.picture.view.media, [pondMedium]);
    assert.deepEqual(unshiftedOther.read.value.picture.view.media, []);
    assert.deepEqual(otherUnderwater.read.value.picture.view.media, [pondMedium]);
    assert.deepEqual(undoneOneTwo.read.value.picture.view.media, []);

    // F) Phillips wind sea (`type: "sea"`, `unbounded: true`) matches Physics `AutoMoviePhysicsFluidWaves.prepare`
    //    and preserves air above the unbounded sea surface (#8948):
    const windSea = {
      type: "sea" as const,
      seed: "bay",
      level: 0.5,
      wind: { x: 8, y: 0, z: 0 },
      shortest: 1.5,
      count: 16,
      choppiness: 0.5,
    };
    const physicsSea = AutoMoviePhysicsFluidWaves.prepare(windSea, gravity);
    assert.ok(physicsSea.success);
    const farWorld = { x: 100, z: -20 };
    // Under +90 deg CCW yaw at origin (0, 10, 0): localX = -dz = +20, localZ = dx = +100.
    const seaSurfaceFar: number = restLevel + physicsSea.value.at(20, 100, 0).height;
    const farBelow = runFilmWaterShot({
      decl: makeHarborDecl("wet", windSea, true),
      cameraPos: { x: farWorld.x, y: seaSurfaceFar - 0.05, z: farWorld.z },
    });
    const farAbove = runFilmWaterShot({
      decl: makeHarborDecl("wet", windSea, true),
      cameraPos: { x: farWorld.x, y: seaSurfaceFar + 0.05, z: farWorld.z },
    });
    assert.ok(farBelow.read?.success && farBelow.read.value.picture.type === "play");
    assert.ok(farAbove.read?.success && farAbove.read.value.picture.type === "play");
    assert.deepEqual(farBelow.read.value.picture.view.media, [pondMedium]);
    assert.deepEqual(farAbove.read.value.picture.view.media, []);

    // G) Invalid wave law (steepness >= 1) surfaces a fault and falls back to still `restLevel` (12 m):
    const invalidWaveHandle = AutoMovieFilmPresentation.prepareEnvironmentMedia(
      makeHarborDecl("wet", {
        type: "gerstner",
        level: 0.75,
        waves: [
          { direction: { x: 1, y: 0, z: 0 }, length: 4, amplitude: 0.4, steepness: 1.5, phase: 0 },
        ],
      }),
    );
    assert.ok(invalidWaveHandle !== null);
    assert.ok(invalidWaveHandle.faults.length > 0);
    assert.deepEqual(invalidWaveHandle.mediaAt({ x: 0, y: 11.8, z: 0 }, 0), [pondMedium]);
    assert.deepEqual(invalidWaveHandle.mediaAt({ x: 0, y: 12.2, z: 0 }, 0), []);
  });

  test("applies shot set changes only to the selected staged environment body", (): void => {
    const runGroundCase = (
      bodies: readonly object[],
      states: readonly { readonly from: number; readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>> }[],
    ) => {
      const envDecl = {
        type: "environment",
        id: "room",
        axes: { mood: ["day", "night"] },
        choices: { mood: "day" },
        entries: [],
      };
      const motion = {
        ...postMotion({ x: 0, y: 1, z: -4 }, { x: 0, y: 0, z: 0 }),
        environmentStates: states,
      };
      const members: readonly object[] = [
        envDecl,
        {
          type: "environment",
          id: "other-env",
          axes: { mood: ["day", "night"] },
          choices: { mood: "day" },
          entries: [],
        },
        {
          type: "staging",
          id: "stage-9042",
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          bodies,
        },
        {
          type: "scene",
          id: "scene-9042",
          name: null,
          environment: { type: "reference", target: "environment", id: "room" },
          staging: { type: "reference", target: "staging", id: "stage-9042" },
        },
        {
          type: "shot",
          id: "shot-9042",
          name: null,
          scene: { type: "reference", target: "scene", id: "scene-9042" },
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
          lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
          focus: { type: "distance", metres: 4 },
          exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
          clearance: { type: "refuse", radius: 0.1 },
          solve: { type: "track" },
          lightSet: null,
          subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
          placement: { type: "fixed", frame: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY_ROT } },
        },
        {
          type: "sequence",
          id: "edit",
          name: null,
          rate: { numerator: 24, denominator: 1 },
          entries: [
            {
              type: "play",
              id: "play-1",
              shot: { type: "reference", target: "shot", id: "shot-9042" },
              trim: { type: "seconds", start: 0, duration: 2 },
              playbackRate: 1,
              transition: null,
              continuity: [],
            },
          ],
        },
      ];
      const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => d.execute(c, k) };
      const bind = AutoMovieFilmOperations.install(registry);
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => "sha256:9042",
        size: () => 0,
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length
            ? undefined
            : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
          return found
            ? ({ id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
            : undefined;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };
      const request: IAutoMovieCompilerRequest = {
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        environment: {
          compile: (arg: unknown) => {
            const d = arg as Partial<IAutoMovieEnvironmentDeclaration>;
            const mood = d.choices?.mood ?? "day";
            return { success: true as const, value: { id: `room-${mood}`, scope: [], key: `k-${mood}`, spaces: [], placements: [] } };
          },
          display: () => ({ success: true as const, value: [] }),
          instances: () => ({ success: true as const, value: [] }),
          lights: () => ({ success: true as const, value: null }),
          lightSets: () => ({ success: true as const, value: [] }),
          collisionWorld: () => ({ success: true as const, value: { key: "k", anchored: [], movable: [] } }),
          anchor: () => ({ success: false as const, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        motion: {} as unknown as IAutoMovieCompilerMotion,
        staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) } as unknown as IAutoMovieCompilerRequest["staging"],
        with: () => request,
        run: (_s, ev) => ev(context) as never,
      };
      const prod = bind(request).prepare("edit");
      assert.ok(prod.success);
      const r0 = prod.value.read(0.2);
      const r1 = prod.value.read(1.2);
      const rBack = prod.value.read(0.2);
      assert.ok(r0.success && r1.success && rBack.success);
      assert.ok(r0.value.picture.type === "play" && r1.value.picture.type === "play" && rBack.value.picture.type === "play");
      return {
        early: r0.value.picture.view.environment?.id,
        late: r1.value.picture.view.environment?.id,
        restored: rBack.value.picture.view.environment?.id,
      };
    };

    const singleGroundBodies = [
      { id: "post", rig: { type: "rig", id: "post" } },
      { id: "ground-body", rig: { type: "reference", target: "environment", id: "room" } },
      { id: "room", rig: { type: "reference", target: "environment", id: "other-env" } },
    ];
    const unrelatedSet = runGroundCase(singleGroundBodies, [
      { from: 1, choices: { '["room"]': { mood: "night" } } },
    ]);
    assert.equal(unrelatedSet.early, "room-day");
    assert.equal(unrelatedSet.late, "room-day");
    assert.equal(unrelatedSet.restored, "room-day");

    const ownSet = runGroundCase(singleGroundBodies, [
      { from: 1, choices: { '["ground-body"]': { mood: "night" } } },
    ]);
    assert.equal(ownSet.early, "room-day");
    assert.equal(ownSet.late, "room-night");
    assert.equal(ownSet.restored, "room-day");

    const twoGrounds = runGroundCase(
      [
        { id: "post", rig: { type: "rig", id: "post" } },
        { id: "g1", rig: { type: "reference", target: "environment", id: "room" } },
        { id: "g2", rig: { type: "reference", target: "environment", id: "room" } },
      ],
      [{ from: 1, choices: { '["room"]': { mood: "night" } } }],
    );
    assert.equal(twoGrounds.early, "room-day");
    assert.equal(twoGrounds.late, "room-day");
  });

  test("retains posed snapshots, room faces, display draws, sights and acoustics across 0/60/90/0, reverse seeks and equal time matching fresh preparation", (): void => {
    const unturned: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const doorRigResult = AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "saloon-door-rig",
        materials: [{ id: "wood" }],
        links: [
          {
            id: "frame",
            mass: null,
            solids: [
              {
                kind: "sphere",
                id: "frame-ball",
                material: "wood",
                radius: 0.1,
                transform: unturned,
              },
            ],
          },
          { id: "leftLeaf", mass: null, solids: [] },
          { id: "rightLeaf", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "leftSwing",
            parent: "frame",
            child: "leftLeaf",
            frame: unturned,
            motion: {
              type: "axes",
              axes: [
                {
                  id: "turn",
                  motion: "turn",
                  direction: { x: 0, y: 1, z: 0 },
                  range: { least: 0, most: 90 },
                  rest: 0,
                },
              ],
            },
          },
          {
            id: "rightSwing",
            parent: "frame",
            child: "rightLeaf",
            frame: unturned,
            motion: {
              type: "axes",
              axes: [
                {
                  id: "turn",
                  motion: "turn",
                  direction: { x: 0, y: 1, z: 0 },
                  range: { least: -90, most: 0 },
                  rest: 0,
                },
              ],
            },
          },
        ],
        sites: [
          {
            id: "center",
            on: { type: "link", id: "frame", frame: unturned },
            surface: { type: "point" },
          },
        ],
      },
    });
    assert.ok(doorRigResult.success);

    const postBase = postMotion({ x: -2, y: 1, z: 0 }, { x: 0, y: 0, z: 0 });
    const doorPath = ["r0", "wing", "ground", "saloon"] as const;
    function doorSet(key: string, ids: string[]): IAutoMovieCompilerEnvironment.IInstances {
      return {
        path: ["r0", "wing", "ground"],
        frame: unturned,
        prototypes: [{ id: "panel", model: { key } as IAutoMovieCompilerEnvironment.IPrototype["model"] }],
        transforms: ids.map((id) => ({
          id, prototype: "panel", translation: { x: 0, y: 0, z: 0 },
          rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 },
        })),
      };
    }
    const stepTimes = Float64Array.of(0, 1, 2, 3, 4);
    const leftCoeffs = Float64Array.of(
      0, 0, 0, 0,
      60, 0, 0, 0,
      90, 0, 0, 0,
      0, 0, 0, 0,
    );
    const rightCoeffs = Float64Array.of(
      0, 0, 0, 0,
      -60, 0, 0, 0,
      -90, 0, 0, 0,
      0, 0, 0, 0,
    );
    const doorMotion: IAutoMovieStagedMotion = {
      ...postBase,
      curves: [
        ...postBase.curves,
        {
          kind: "place" as const,
          width: 3 as const,
          times: Float64Array.of(0, 4),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        },
        {
          kind: "attitude" as const,
          width: 4 as const,
          times: Float64Array.of(0, 4),
          coefficients: Float64Array.of(
            0, 0, 0, 0,
            0, 0, 0, 0,
            0, 0, 0, 0,
            1, 0, 0, 0,
          ),
        },
        { kind: "scalar" as const, width: 1 as const, times: stepTimes, coefficients: leftCoeffs },
        { kind: "scalar" as const, width: 1 as const, times: stepTimes, coefficients: rightCoeffs },
      ],
      orders: [{ interval: postBase.interval, bodies: Int32Array.of(0, 1) }],
      bodies: [
        postBase.bodies[0]!,
        {
          id: "saloon-body",
          rig: doorRigResult.value,
          exists: [postBase.interval],
          coordinates: Int32Array.of(4, 5),
          still: Float64Array.of(0, 0),
          placements: [
            { type: "free", interval: postBase.interval, place: 2, attitude: 3 },
          ],
          loose: [],
        },
      ],
    };

    const makeBoxFaces = (
      prefix: string,
      minX: number,
      maxX: number,
      minY: number,
      maxY: number,
      minZ: number,
      maxZ: number,
      sharedWallX: number,
      neighborId: string,
      fillArea: number,
    ): readonly IAutoMovieEnvironmentRoomFace[] => {
      const opening: IAutoMovieEnvironmentRoomFace.IOpening = {
        id: "saloon-opening",
        to: neighborId,
        placement: "saloon-door",
        outline: [
          { x: sharedWallX, y: 0, z: -0.5 },
          { x: sharedWallX, y: 0, z: 0.5 },
          { x: sharedWallX, y: 2, z: 0.5 },
          { x: sharedWallX, y: 2, z: -0.5 },
        ],
        fill:
          fillArea > 0
            ? [{ area: fillArea, material: "wood" }]
            : [],
      };
      return [
        {
          id: `${prefix}-floor`,
          kind: "floor",
          outline: [
            { x: minX, y: minY, z: minZ },
            { x: minX, y: minY, z: maxZ },
            { x: maxX, y: minY, z: maxZ },
            { x: maxX, y: minY, z: minZ },
          ],
          holes: [],
          openings: [],
          normal: { x: 0, y: 1, z: 0 },
          material: "wood",
          behind: null,
        },
        {
          id: `${prefix}-ceiling`,
          kind: "ceiling",
          outline: [
            { x: minX, y: maxY, z: minZ },
            { x: maxX, y: maxY, z: minZ },
            { x: maxX, y: maxY, z: maxZ },
            { x: minX, y: maxY, z: maxZ },
          ],
          holes: [],
          openings: [],
          normal: { x: 0, y: -1, z: 0 },
          material: "plaster",
          behind: null,
        },
        {
          id: `${prefix}-west`,
          kind: "wall",
          outline: [
            { x: minX, y: minY, z: minZ },
            { x: minX, y: maxY, z: minZ },
            { x: minX, y: maxY, z: maxZ },
            { x: minX, y: minY, z: maxZ },
          ],
          holes: [],
          openings: sharedWallX === minX ? [opening] : [],
          normal: { x: 1, y: 0, z: 0 },
          material: "concrete",
          behind: sharedWallX === minX ? neighborId : null,
        },
        {
          id: `${prefix}-east`,
          kind: "wall",
          outline: [
            { x: maxX, y: minY, z: maxZ },
            { x: maxX, y: maxY, z: maxZ },
            { x: maxX, y: maxY, z: minZ },
            { x: maxX, y: minY, z: minZ },
          ],
          holes: [],
          openings: sharedWallX === maxX ? [opening] : [],
          normal: { x: -1, y: 0, z: 0 },
          material: "concrete",
          behind: sharedWallX === maxX ? neighborId : null,
        },
        {
          id: `${prefix}-south`,
          kind: "wall",
          outline: [
            { x: maxX, y: minY, z: minZ },
            { x: maxX, y: maxY, z: minZ },
            { x: minX, y: maxY, z: minZ },
            { x: minX, y: minY, z: minZ },
          ],
          holes: [],
          openings: [],
          normal: { x: 0, y: 0, z: 1 },
          material: "concrete",
          behind: null,
        },
        {
          id: `${prefix}-north`,
          kind: "wall",
          outline: [
            { x: minX, y: minY, z: maxZ },
            { x: minX, y: maxY, z: maxZ },
            { x: maxX, y: maxY, z: maxZ },
            { x: maxX, y: minY, z: maxZ },
          ],
          holes: [],
          openings: [],
          normal: { x: 0, y: 0, z: -1 },
          material: "concrete",
          behind: null,
        },
      ];
    };

    const buildHarness = (withPoseableDoor: boolean, eventTimes: readonly number[], sameKey = false) => {
      const restEnv: IAutoMovieCompiledEnvironment = Object.freeze({
        id: "saloon-env",
        scope: [],
        key: "pose:0",
        spaces: Object.freeze([
          { id: "hall-west", path: ["r0", "wing", "ground", "west"] as const, surfaces: [] },
          { id: "hall-east", path: ["r0", "wing", "ground", "east"] as const, surfaces: [] },
        ]),
        placements: Object.freeze([
          {
            id: "saloon-door",
            entryId: "saloon",
            path: doorPath,
            iterations: [],
            frame: unturned,
            model: null,
            bounds: { min: { x: -0.1, y: 0, z: -0.5 }, max: { x: 0.1, y: 2, z: 0.5 } },
            anchored: true,
            anchoredParts: [],
          },
        ]),
      });

      const counts = { pose: 0, display: 0, roomFaces: 0, sights: 0 };
      const angles = new Map<IAutoMovieCompiledEnvironment, number>();
      const fillAreaForAngle = (deg: number): number => {
        const abs = Math.abs(deg);
        if (abs >= 89.5) return 0;
        if (abs >= 59.5) return 1.0; // exact 50% fill at 60 deg
        return 2.0; // exact 100% fill at 0 deg
      };

      const members: readonly object[] = [
        { type: "environment", id: "saloon-env", entries: [] },
        {
          type: "staging",
          id: "saloon-staging",
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          bodies: withPoseableDoor
            ? [
                { id: "post", rig: { type: "rig", id: "post" } },
                {
                  id: "saloon-body",
                  rig: { type: "rig", id: "saloon-door-rig" },
                  replaces: { path: doorPath, iterations: [] },
                },
              ]
            : [{ id: "post", rig: { type: "rig", id: "post" } }],
        },
        {
          type: "scene",
          id: "saloon-scene",
          name: null,
          environment: { type: "reference", target: "environment", id: "saloon-env" },
          staging: { type: "reference", target: "staging", id: "saloon-staging" },
        },
        {
          type: "shot",
          id: "saloon-shot",
          name: null,
          scene: { type: "reference", target: "scene", id: "saloon-scene" },
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 4 } },
          lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
          focus: { type: "distance", metres: 4 },
          exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
          clearance: { type: "refuse", radius: 0.1 },
          solve: { type: "track" },
          lightSet: null,
          subjects: [
            {
              id: "hero",
              frames: [{ type: "body", body: "post", frame: "base" }],
              hard: null,
              dead: null,
            },
          ],
          events: eventTimes.map((t, idx) => ({
            id: `knock-${idx}`,
            kind: "action" as const,
            at: { type: "second", seconds: t },
            subjects: ["post"],
            sound: { referenceMeters: 1 },
          })),
          placement: {
            type: "fixed",
            frame: { position: { x: 2, y: 1.5, z: 0 }, rotation: IDENTITY_ROT },
          },
        },
        {
          type: "sequence",
          id: "edit",
          name: null,
          rate: { numerator: 24, denominator: 1 },
          entries: [
            {
              type: "play",
              id: "play-1",
              shot: { type: "reference", target: "shot", id: "saloon-shot" },
              trim: { type: "seconds", start: 0, duration: 4 },
              playbackRate: 1,
              transition: null,
              continuity: [],
            },
          ],
        },
      ];

      const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => d.execute(c, k) };
      const context: IAutoMovieCompilerQueryContext = {
        digest: () => "sha256:8894",
        size: () => 0,
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length
            ? undefined
            : members.find(
                (m) =>
                  (m as Record<string, unknown>).type === target &&
                  (m as Record<string, unknown>).id === id,
              );
          return found
            ? ({
                id,
                field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }),
              } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
            : undefined;
        },
        service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
          return fn(i);
        },
      };

      const request: IAutoMovieCompilerRequest = {
        model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
        environment: {
          compile: () => ({ success: true as const, value: restEnv }),
          pose: (poseReq: IAutoMovieCompilerEnvironment.IPose) => {
            counts.pose += 1;
            const st = poseReq.states?.find(
              (s) => JSON.stringify(s.path) === JSON.stringify(doorPath),
            );
            const leftAngle = st?.state.leftSwing?.[0] ?? 0;
            const rightAngle = st?.state.rightSwing?.[0] ?? 0;
            assert.equal(rightAngle, leftAngle === 0 ? 0 : -leftAngle);
            const snap: IAutoMovieCompiledEnvironment = Object.freeze({
              ...restEnv,
              key: sameKey ? restEnv.key : `pose:${leftAngle}`,
            });
            angles.set(snap, leftAngle);
            return { success: true as const, value: snap, warnings: [{
              kind: "service", severity: "warning", reason: "posed " + snap.key,
              sources: [], iterations: [],
            }] };
          },
          display: (env: IAutoMovieCompiledEnvironment) => {
            counts.display += 1;
            const deg = angles.get(env) ?? 0;
            return {
              success: true as const,
              warnings: env === restEnv ? [] : [{
                kind: "service", severity: "warning", reason: "draw " + env.key,
                sources: [], iterations: [],
              }],
              value: [
                {
                  placement: "saloon-door",
                  frame: unturned,
                  model: { id: `door-mesh-${deg}`, meshes: [] },
                } as unknown as IAutoMovieCompilerEnvironment.IDraw,
              ],
            };
          },
          instances: (env: IAutoMovieCompiledEnvironment) => ({
            success: true as const, value: env === restEnv ? [] : [doorSet(env.key, ["saloon", "sign"])],
          }),
          roomFaces: ({
            environment: env,
            spaceId,
          }: {
            readonly environment: IAutoMovieCompilerEnvironment.IKey;
            readonly spaceId: string;
          }) => {
            counts.roomFaces += 1;
            const deg = typeof env === "object" && "key" in env ? angles.get(env) ?? 0 : 0;
            const fillArea = fillAreaForAngle(deg);
            if (spaceId === "hall-west") {
              return {
                success: true as const,
                value: makeBoxFaces("west", -4, 0, 0, 3, -2, 2, 0, "hall-east", fillArea),
              };
            }
            if (spaceId === "hall-east") {
              return {
                success: true as const,
                value: makeBoxFaces("east", 0, 4, 0, 3, -2, 2, 0, "hall-west", fillArea),
              };
            }
            return { success: true as const, value: [] };
          },
          sights: (env: IAutoMovieCompilerEnvironment.IKey) => {
            counts.sights += 1;
            const deg = typeof env === "object" && "key" in env ? angles.get(env) ?? 0 : 0;
            const open = Math.abs(deg) >= 59.5;
            return {
              success: true as const,
              value: [
                {
                  id: "through-saloon",
                  path: ["r0", "wing", "ground", "through-saloon"] as const,
                  verdict: open ? ("met" as const) : ("broken" as const),
                  share: open ? 1 : 0,
                  bounds: { min: open ? 1 : 0, max: open ? 1 : 0 },
                  proven: true,
                  primaryBlocker: open ? null : "saloon-door",
                  raysCast: 16,
                },
              ],
            };
          },
          lights: () => ({ success: true as const, value: null }),
          lightSets: () => ({ success: true as const, value: [] }),
          collisionWorld: () => ({ success: true as const, value: { key: "pose:0", anchored: [], movable: [] } }),
          anchor: () => ({ success: false as const, value: null, errors: [] }),
        } as unknown as IAutoMovieCompilerEnvironment,
        motion: {} as unknown as IAutoMovieCompilerMotion,
        staging: {
          compile: () => ({
            success: true,
            value: {
              motion: withPoseableDoor ? doorMotion : postBase,
              report: { statements: [] },
            },
          }),
        } as unknown as IAutoMovieCompilerRequest["staging"],
        with: () => request,
        run: (_s, ev) => ev(context) as never,
      };
      const prod = AutoMovieFilmOperations.install(registry)(request).prepare("edit");
      assert.ok(prod.success);
      return { prod: prod.value, request, counts, restEnv };
    };

    // 1. Retained sequence across 0 -> 60 -> 90 -> 0, reverse 90 -> 60 -> 0, and equal-time 60 === 60:
    const retained = buildHarness(true, [0.25, 1.25, 2.25, 3.25]);
    const r0 = retained.prod.read(0.25);
    const r60 = retained.prod.read(1.25);
    const r90 = retained.prod.read(2.25);
    const r0Back = retained.prod.read(3.25);
    const rev90 = retained.prod.read(2.25);
    const rev60 = retained.prod.read(1.25);
    const rev0 = retained.prod.read(0.25);
    const eq60 = retained.prod.read(1.25);

    const views = [r0, r60, r90, r0Back, rev90, rev60, rev0, eq60].map((r) => {
      assert.ok(r.success && r.value.picture.type === "play");
      const key = r.value.picture.view.environment!.key;
      assert.deepEqual(r.warnings?.map((row) => row.reason), ["posed " + key, "draw " + key]);
      // The poseable rig replaces the door, leaving the sign in this pose's set.
      assert.deepEqual(r.value.picture.view.instances, [doorSet(key, ["sign"])]);
      return r.value.picture.view;
    });
    const [v0, v60, v90, v0Back, vRev90, vRev60, vRev0, vEq60] = views as [
      typeof views[number],
      typeof views[number],
      typeof views[number],
      typeof views[number],
      typeof views[number],
      typeof views[number],
      typeof views[number],
      typeof views[number],
    ];
    // Frozen rest snapshot was never mutated; keys follow 0 -> 60 -> 90 -> 0 and reverse cleanly.
    assert.equal(retained.restEnv.key, "pose:0");
    assert.equal(v0.environment?.key, "pose:0");
    assert.equal(v60.environment?.key, "pose:60");
    assert.equal(v90.environment?.key, "pose:90");
    assert.equal(v0Back.environment?.key, "pose:0");
    assert.equal(vRev90.environment?.key, "pose:90");
    assert.equal(vRev60.environment?.key, "pose:60");
    assert.equal(vRev0.environment?.key, "pose:0");
    assert.equal(vEq60.environment?.key, "pose:60");
    assert.deepEqual(v0Back.draws, v0.draws);
    assert.deepEqual(vRev60.draws, v60.draws);
    assert.deepEqual(vEq60.draws, v60.draws);
    // Only 3 unique poses (0, 60, 90) across 8 forward+reverse+repeat reads!
    assert.equal(retained.counts.pose, 3);
    // Rest and posed zero are separate publications even with the same key.
    assert.equal(retained.counts.display, 4);

    // 2. Share sights for repeated reads of the same published pose.
    const stages = prepareStages(retained.request);
    const s0 = stages.sights!(v0.environment!);
    const s60 = stages.sights!(v60.environment!);
    const s90 = stages.sights!(v90.environment!);
    const s0Back = stages.sights!(v0Back.environment!);
    const sRev60 = stages.sights!(vRev60.environment!);
    assert.equal(s0?.value?.[0]?.verdict, "broken");
    assert.equal(s60?.value?.[0]?.verdict, "met");
    assert.equal(s90?.value?.[0]?.verdict, "met");
    assert.equal(s0Back?.value?.[0]?.verdict, "broken");
    assert.equal(sRev60?.value?.[0]?.verdict, "met");
    assert.equal(retained.counts.sights, 3);

    // 3. Production sound across 0 -> 60 -> 90 -> 0:
    const transport = AutoMovieFilmOperations.transport();
    const soundRes = transport.sound(retained.prod);
    assert.ok(soundRes.success);
    assert.equal(soundRes.value.events.length, 4);
    const [e0, e60, e90, e0Back] = soundRes.value.events;
    assert.ok(
      e0?.acousticResponse?.success &&
        e0.acousticResponse.value.type === "available" &&
        e60?.acousticResponse?.success &&
        e60.acousticResponse.value.type === "available" &&
        e90?.acousticResponse?.success &&
        e90.acousticResponse.value.type === "available" &&
        e0Back?.acousticResponse?.success &&
        e0Back.acousticResponse.value.type === "available",
    );
    const b0 = e0.acousticResponse.value.transmissionBands!;
    const b60 = e60.acousticResponse.value.transmissionBands!;
    const b90 = e90.acousticResponse.value.transmissionBands!;
    for (let b = 0; b < 3; ++b) {
      assert.ok(
        b0[b]!.gain < b60[b]!.gain,
        `band ${b}: 0 deg must attenuate more than 60 deg`,
      );
      assert.ok(
        b60[b]!.gain < b90[b]!.gain,
        `band ${b}: 60 deg must attenuate more than 90 deg`,
      );
      assert.ok(Math.abs(b90[b]!.gain - 1) < 1e-9);
    }
    // Returning to 0 deg reproduces the exact initial 0 deg acoustic response bit-for-bit!
    assert.deepEqual(e0Back.acousticResponse, e0.acousticResponse);
    const sameKey = buildHarness(true, [0.25, 1.25, 2.25, 3.25], true);
    const changed = transport.sound(sameKey.prod);
    assert.ok(changed.success);
    assert.deepEqual(changed.value.events.map(({ acousticResponse }) => {
      assert.ok(acousticResponse?.success && acousticResponse.value.type === "available");
      return acousticResponse.value.transmissionBands;
    }), [b0, b60, b90, b0]);
    assert.equal(sameKey.counts.roomFaces, 6);
    // Verify 60 deg (50% posed fill area) was NOT double-scaled (power = 0.5 + 0.5 * solidPower, so gain > sqrt(0.5) ~ 0.707 and < sqrt(0.75) ~ 0.866):
    assert.ok(
      b60[1]!.gain > 0.70 && b60[1]!.gain < 0.76,
      `expected single-fill 50% gain near 0.707..0.75 (not double-scaled ~0.866), got ${b60[1]!.gain}`,
    );

    // 4. Fresh single-read comparison at 90, 60, and 0 matches retained multi-seek reads bit-for-bit:
    for (const [second, expectedView, expectedEvent] of [
      [2.25, vRev90, e90],
      [1.25, vRev60, e60],
      [0.25, vRev0, e0],
    ] as const) {
      const fresh = buildHarness(true, [second]);
      const freshRead = fresh.prod.read(second);
      assert.ok(freshRead.success && freshRead.value.picture.type === "play");
      assert.equal(freshRead.value.picture.view.environment?.key, expectedView.environment?.key);
      assert.deepEqual(freshRead.value.picture.view.draws, expectedView.draws);
      const freshSound = transport.sound(fresh.prod);
      assert.ok(freshSound.success && freshSound.value.events.length === 1);
      assert.deepEqual(
        freshSound.value.events[0]!.acousticResponse,
        expectedEvent!.acousticResponse,
      );
    }

    // 5. Static negative control (no poseable placed body): 0 `environment.pose` calls!
    const staticRun = buildHarness(false, [0.25, 1.25]);
    const staticRead = staticRun.prod.read(1.25);
    assert.ok(staticRead.success);
    assert.ok(transport.sound(staticRun.prod).success);
    assert.equal(staticRun.counts.pose, 0);
  });

  test("evaluates rotated enclosed rooms and transformed sites without AABB-corner inflation", (): void => {
    const rotY = (p: { readonly x: number; readonly y: number; readonly z: number }, deg: number) => {
      const r = (deg * Math.PI) / 180;
      const c = Math.cos(r);
      const s = Math.sin(r);
      return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
    };
    const buildRoom = (deg: number) => {
      const pts = (arr: readonly { readonly x: number; readonly y: number; readonly z: number }[]) =>
        arr.map((p) => rotY(p, deg));
      const faces: readonly IAutoMovieEnvironmentRoomFace[] = [
        {
          id: "floor",
          kind: "floor",
          outline: pts([
            { x: -2, y: 0, z: -2 },
            { x: -2, y: 0, z: 2 },
            { x: 2, y: 0, z: 2 },
            { x: 2, y: 0, z: -2 },
          ]),
          holes: [],
          openings: [],
          normal: { x: 0, y: 1, z: 0 },
          material: "wood",
          behind: null,
        },
        {
          id: "ceiling",
          kind: "ceiling",
          outline: pts([
            { x: -2, y: 3, z: -2 },
            { x: 2, y: 3, z: -2 },
            { x: 2, y: 3, z: 2 },
            { x: -2, y: 3, z: 2 },
          ]),
          holes: [],
          openings: [],
          normal: { x: 0, y: -1, z: 0 },
          material: "plaster",
          behind: null,
        },
        {
          id: "w-west",
          kind: "wall",
          outline: pts([
            { x: -2, y: 0, z: -2 },
            { x: -2, y: 3, z: -2 },
            { x: -2, y: 3, z: 2 },
            { x: -2, y: 0, z: 2 },
          ]),
          holes: [],
          openings: [],
          normal: rotY({ x: 1, y: 0, z: 0 }, deg),
          material: "plaster",
          behind: null,
        },
        {
          id: "w-east",
          kind: "wall",
          outline: pts([
            { x: 2, y: 0, z: 2 },
            { x: 2, y: 3, z: 2 },
            { x: 2, y: 3, z: -2 },
            { x: 2, y: 0, z: -2 },
          ]),
          holes: [],
          openings: [],
          normal: rotY({ x: -1, y: 0, z: 0 }, deg),
          material: "plaster",
          behind: null,
        },
        {
          id: "w-south",
          kind: "wall",
          outline: pts([
            { x: 2, y: 0, z: -2 },
            { x: 2, y: 3, z: -2 },
            { x: -2, y: 3, z: -2 },
            { x: -2, y: 0, z: -2 },
          ]),
          holes: [],
          openings: [],
          normal: rotY({ x: 0, y: 0, z: 1 }, deg),
          material: "plaster",
          behind: null,
        },
        {
          id: "w-north",
          kind: "wall",
          outline: pts([
            { x: -2, y: 0, z: 2 },
            { x: -2, y: 3, z: 2 },
            { x: 2, y: 3, z: 2 },
            { x: 2, y: 0, z: 2 },
          ]),
          holes: [],
          openings: [],
          normal: rotY({ x: 0, y: 0, z: -1 }, deg),
          material: "plaster",
          behind: null,
        },
      ];
      const halfRad = (deg * Math.PI) / 360;
      const q = { x: 0, y: Math.sin(halfRad), z: 0, w: Math.cos(halfRad) };
      const env: IAutoMovieCompiledEnvironment = {
        id: `rot-room-${deg}`,
        scope: [],
        key: `rot-${deg}`,
        spaces: [
          {
            id: "chamber",
            path: ["chamber"],
            surfaces: [],
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: q },
          },
        ],
        placements: [],
      };
      return preparePlaceAcoustics(env, () => faces)!;
    };

    const unrotated = buildRoom(0);
    const rotated = buildRoom(45);
    assert.ok(unrotated !== null && rotated !== null);

    // Interior point (0.5, 1.5, 0.5) is enclosed in both with invariant Eyring decay:
    const res0 = unrotated.resolveIfEnclosed!({ x: 0.5, y: 1.5, z: 0.5 }, { x: -0.5, y: 1.5, z: -0.5 }, 1.414, 1);
    const res45 = rotated.resolveIfEnclosed!({ x: 0.5, y: 1.5, z: 0.5 }, { x: -0.5, y: 1.5, z: -0.5 }, 1.414, 1);
    assert.ok(
      res0?.success &&
        res0.value.type === "available" &&
        res45?.success &&
        res45.value.type === "available",
    );
    assert.equal(res0.value.path, "same-room");
    assert.equal(res45.value.path, "same-room");
    assert.ok(
      res0.value.reverberationTimeSeconds !== null &&
        res45.value.reverberationTimeSeconds !== null &&
        Math.abs(res0.value.reverberationTimeSeconds - res45.value.reverberationTimeSeconds) < 1e-9,
      `Eyring RT60 must be rotation-invariant: ${res0.value.reverberationTimeSeconds} vs ${res45.value.reverberationTimeSeconds}`,
    );
    assert.ok(
      res0.value.directToDiffuseRatio !== null &&
        res45.value.directToDiffuseRatio !== null &&
        Math.abs(res0.value.directToDiffuseRatio - res45.value.directToDiffuseRatio) < 1e-9,
    );

    // AABB-corner point (2.1, 1.5, 2.1) lies inside the axis-aligned bounding box [-2.828, 2.828]
    // of the 45 deg rotated room, but OUTSIDE the actual rotated walls (|x| + |z| = 4.2 > 2.828)!
    const cornerOutside = rotated.resolveIfEnclosed!(
      { x: 2.1, y: 1.5, z: 2.1 },
      { x: 2.0, y: 1.5, z: 2.0 },
      0.141,
      1,
    );
    assert.ok(
      cornerOutside === null ||
        (cornerOutside.success &&
          cornerOutside.value.type === "available" &&
          cornerOutside.value.path === "outdoor"),
    );
  });
});
