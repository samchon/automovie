import type {
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMoviePart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { checkPartDetailCoverage } from "./checkPartDetailCoverage";
import { collectCommittedPartFamilies } from "./collectCommittedPartFamilies";
import { comparePartPhysics } from "./comparePartPhysics";
import { partSurfaceDigest } from "./partSurfaceDigest";

const BASE_PORT = {
  frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
  accepts: "base" as const,
};

function plainBox(): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
  });
}

function detailedBox(): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
    drawing: {
      type: "revolve",
      profile: [
        { x: 0.05, y: -0.05 },
        { x: 0.08, y: 0 },
        { x: 0.05, y: 0.05 },
      ],
    },
  });
}

function invalidHighDrawingBox(): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
    // Single-point revolve profile fails high appearance compilation while retaining the low base box.
    drawing: {
      type: "revolve",
      profile: [{ x: 0.05, y: 0 }],
    },
  });
}

function meshModel(
  positions: readonly number[],
  indices: readonly number[],
  r: number,
  g: number,
  b: number,
): IAutoMovieModel {
  return {
    id: "mesh",
    name: "mesh",
    origin: "generated",
    body: null,
    asset: null,
    materials: [
      {
        id: "mat",
        name: "mat",
        baseColor: { r, g, b, a: 1, hex: null },
        metallic: 0,
        roughness: 0.5,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      },
    ],
    parts: [
      {
        id: "body",
        name: "body",
        material: "mat",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array(positions),
            normals: null,
            uvs: null,
            indices: new Uint32Array(indices),
            skin: null,
          },
        },
      },
    ],
    affordances: [],
    lights: [],
  };
}

describe("part low-vs-high detail inventory coverage", (): void => {
  test("rejects equal low and high detail surfaces unless justified in inventory", (): void => {
    const report: IPartDetailCheck.IReport = checkPartDetailCoverage([
      {
        key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        owner: "AC36",
        target: "AC36:PlainUnjustified",
        build: plainBox,
      },
      {
        key: "models/test/PlainJustified.ts#PlainJustified.part",
        owner: "AC36",
        target: "AC36:PlainJustified",
        sameDetailReason: "Simple rectangular block has no finer geometric detail.",
        build: plainBox,
      },
      {
        key: "models/test/DetailedPart.ts#DetailedPart.part",
        owner: "AC36",
        target: "AC36:DetailedPart",
        build: detailedBox,
      },
      {
        key: "models/test/StaleReason.ts#StaleReason.part",
        owner: "AC36",
        target: "AC36:StaleReason",
        sameDetailReason: "Stale excuse even though high drawing exists.",
        build: detailedBox,
      },
    ]);

    assert.equal(report.checked, 4);
    assert.equal(report.differing, 2);
    assert.equal(report.justifiedEqual, 1);
    assert.equal(report.unjustifiedEqual, 1);
    assert.deepEqual(
      report.findings.map(({ kind, key }) => ({ kind, key })),
      [
        {
          kind: "equal-detail",
          key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        },
        {
          kind: "stale-same-detail-reason",
          key: "models/test/StaleReason.ts#StaleReason.part",
        },
      ],
    );
  });

  test("rejects invalid high fallback, material-only edits, rotated sites, unsampled vertex edits and throwing variants", (): void => {
    // 1. Invalid high drawing that retains fallback base geometry must fail as compile-error.
    const invalidReport: IPartDetailCheck.IReport = checkPartDetailCoverage([
      {
        key: "models/test/InvalidHigh.ts#InvalidHigh.part",
        owner: "AC36",
        target: "AC36:InvalidHigh",
        build: invalidHighDrawingBox,
      },
      {
        key: "models/test/BrokenVariant.ts#BrokenVariant.part",
        owner: "AC36",
        target: "AC36:BrokenVariant",
        build: (): IAutoMoviePart => {
          throw new Error("Missing named variant beside valid default");
        },
      },
    ]);
    assert.deepEqual(
      invalidReport.findings.map(({ kind, key }) => ({ kind, key })),
      [
        {
          kind: "build-error",
          key: "models/test/BrokenVariant.ts#BrokenVariant.part",
        },
        {
          kind: "compile-error",
          key: "models/test/InvalidHigh.ts#InvalidHigh.part",
        },
      ],
    );

    // 2. Material/color-only change yields identical surface digest; unsampled vertex or index flip differs.
    const basePositions: number[] = Array.from({ length: 300 }, (_, i) => i * 0.001);
    const baseIndices: number[] = [0, 1, 2, 2, 3, 4];
    const baseDigest = partSurfaceDigest(meshModel(basePositions, baseIndices, 1, 1, 1));
    const recoloredDigest = partSurfaceDigest(meshModel(basePositions, baseIndices, 1, 0, 0));
    assert.equal(baseDigest.digest, recoloredDigest.digest);

    const movedUnsampled: number[] = [...basePositions];
    movedUnsampled[145] = movedUnsampled[145]! + 0.01;
    const movedDigest = partSurfaceDigest(meshModel(movedUnsampled, baseIndices, 1, 1, 1));
    assert.notEqual(baseDigest.digest, movedDigest.digest);

    const reindexedDigest = partSurfaceDigest(
      meshModel(basePositions, [0, 2, 1, 2, 3, 4], 1, 1, 1),
    );
    assert.notEqual(baseDigest.digest, reindexedDigest.digest);

    // 3. Rotated site at fixed xyz, changed inertia, and changed collider are all rejected.
    const site = (rx: number, rw: number): IAutoMovieModelPlace => ({
      id: "grip",
      frame: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: { x: rx, y: 0, z: 0, w: rw },
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      surface: { type: "point" },
    });
    const physicsFindings = comparePartPhysics({
      key: "models/test/PhysicsDrift.ts#PhysicsDrift.part",
      owner: "AC36",
      target: "AC36:PhysicsDrift",
      lowProps: {
        mass: 2,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
      },
      highProps: {
        mass: 2,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { xx: 2, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
      },
      lowJoints: [],
      highJoints: [],
      lowSites: [site(0, 1)],
      highSites: [site(Math.SQRT1_2, Math.SQRT1_2)],
      lowSolids: {
        body: [
          {
            id: "s1",
            kind: "sphere",
            material: "steel",
            radius: 0.1,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      highSolids: {
        body: [
          {
            id: "s1",
            kind: "sphere",
            material: "steel",
            radius: 0.12,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    });
    assert.deepEqual(
      physicsFindings.map(({ kind }) => kind),
      ["mass-mismatch", "sites-mismatch", "solids-mismatch"],
    );
  });

  test("verifies create-named composable assembly builders and extra part exports", (): void => {
    const keys: ReadonlySet<string> = new Set([
      "models/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.create",
      "models/music/AutoMovieArchetypeKeyBank.ts#AutoMovieArchetypeKeyBank.create",
      "models/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.create",
      "models/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.create",
      "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub",
      "models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform",
    ]);
    const subjects: readonly IPartDetailCheck.ISubject[] =
      collectCommittedPartFamilies().filter((s) => keys.has(s.key));
    assert.equal(subjects.length, keys.size);
    const report: IPartDetailCheck.IReport = checkPartDetailCoverage(subjects);
    assert.deepEqual(report.findings, []);
  });

  test.each([
    "AC31",
    "AC32",
    "AC33",
    "AC34",
    "AC35",
    "AC36",
    "AC37",
    "AC38",
    "AC39",
  ] as const)(
    "verifies low and high detail surfaces and physical invariance for %s part families",
    (owner): void => {
      const subjects: readonly IPartDetailCheck.ISubject[] =
        collectCommittedPartFamilies().filter((s) => s.owner === owner);
      assert.ok(subjects.length > 0, `Expected committed part families for ${owner}`);

      const report: IPartDetailCheck.IReport = checkPartDetailCoverage(subjects);
      assert.deepEqual(
        report.findings,
        [],
        `${owner}: checked=${report.checked} differing=${report.differing} justifiedEqual=${report.justifiedEqual} unjustifiedEqual=${report.unjustifiedEqual} findings=${report.findings.length}`,
      );
    },
  );
});
