import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshPlanting,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingMeshPlan,
  IAutoMoviePlantingState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { growPlant } from "../planting-growth/growPlant";
import { meshPlanting } from "./meshPlanting";
import { modelPlanting } from "./modelPlanting";
import { preparePlantingMesh } from "./preparePlantingMesh";

/** Each fork keeps this share of what bears it. */
const FORK: number = 0.9;

/** A small tree: a leader that carries each branch on, and two side limbs. */
function tree(
  seed: number = 5,
  { growth, ...partial }: Partial<Omit<IAutoMoviePlantingDomain, "growth">> & { growth?: Partial<IAutoMoviePlantingDomain["growth"]> } = {},
): IAutoMoviePlantingDomain {
  const borne = { limb: "stem", radius: FORK, size: 0.7, vary: { size: 0.2, angle: 8, turn: 10 } } as const;
  return {
    version: 1,
    id: "tree",
    units: "meter",
    growth: {
      seed,
      first: "stem",
      radius: 0.1,
      rounds: 4,
      age: { stage: 1, onset: 0.2 },
      limbs: {
        stem: {
          length: 2,
          taper: 0.4,
          gnarl: 0,
          twist: 0,
          sections: 1,
          bears: [
            { ...borne, id: "lead", start: 1, angle: 6, around: { from: 90, step: 0 } },
            { ...borne, id: "low", start: 0.5, angle: 47, around: { from: 68, step: 0 } },
            { ...borne, id: "high", start: 0.75, angle: 56, around: { from: 253, step: 0 } },
          ],
        },
      },
      ...growth,
    },
    organs: [
      {
        id: "leaf",
        density: 30,
        minLevel: 2,
        size: { x: 0.05, y: 0.09, z: 0.01 },
        scaleJitter: 0.2,
        rollJitter: 0.1,
        attachment: { divergenceDeg: 137.5, petiole: 0.01, insertionDeg: 55 },
      },
    ],
    budget: { maxBranches: 100, maxOrgans: 5000 },
    ...partial,
  };
}

const LEVELS: IAutoMoviePlantingDetail[] = [
  { tolerance: 0.001, ringSpacing: 0.15, minRadius: 0, joinDeg: 30, organShare: 1, maxOrganGrowth: 3 },
  { tolerance: 0.004, ringSpacing: 0.4, minRadius: 0.01, joinDeg: 30, organShare: 0.5, maxOrganGrowth: 3 },
  { tolerance: 0.02, minRadius: 0.03, joinDeg: 30, organShare: 0.15, maxOrganGrowth: 3 },
];

/** A level of a plant that bears leaves only, or nothing. */
interface IDrawn {
  plan: IAutoMoviePlantingMeshPlan;
  wood: IAutoMovieMesh;
  leaves: IAutoMovieMesh;
  woodPlan: IAutoMoviePlantingMeshPlan.IPart;
  leafPlan: IAutoMoviePlantingMeshPlan.IPart;
}

function draw(plant: IAutoMoviePlantingState, detail: IAutoMoviePlantingDetail): IDrawn {
  const result = meshPlanting({ plant, detail });
  assert.ok(result.success, JSON.stringify(result));
  const { plan, meshes }: IAutoMovieMeshPlanting.IResult = result.value;
  return { plan, wood: meshes[0]!, leaves: meshes[1]!, woodPlan: plan.parts[0]!, leafPlan: plan.parts[1]! };
}

const point = (mesh: IAutoMovieMesh, vertex: number): IAutoMovieVector3 => ({
  x: mesh.positions[3 * vertex]!,
  y: mesh.positions[3 * vertex + 1]!,
  z: mesh.positions[3 * vertex + 2]!,
});
const apart = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Vertices by the triangles of the mesh and their area. */
function areas(mesh: IAutoMovieMesh): number[] {
  const out: number[] = [];
  for (let k: number = 0; k < mesh.indices!.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((corner: number): IAutoMovieVector3 => point(mesh, mesh.indices![k + corner]!)) as [
      IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3,
    ];
    const u: IAutoMovieVector3 = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    const v: IAutoMovieVector3 = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
    out.push(Math.hypot(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x) / 2);
  }
  return out;
}

const sum = (values: readonly number[]): number => values.reduce((total: number, value: number): number => total + value, 0);

describe("meshPlanting", () => {
  const plant: IAutoMoviePlantingState = growPlant(tree());
  const levels: IDrawn[] = LEVELS.map((detail) => draw(plant, detail));

  test("builds sound meshes of exactly the planned size over twenty seeds", () => {
    for (let seed: number = 0; seed < 20; ++seed) {
      const grown: IAutoMoviePlantingState = growPlant(tree(seed));
      for (const detail of LEVELS) {
        const planned = preparePlantingMesh({ plant: grown, detail });
        assert.ok(planned.success);
        const { plan, wood, leaves, woodPlan, leafPlan } = draw(grown, detail);
        assert.deepEqual(planned.value.plan, plan);
        for (const [mesh, count] of [[wood, woodPlan], [leaves, leafPlan]] as const) {
          assert.equal(mesh.positions.length, 3 * count.vertices);
          assert.equal(mesh.normals!.length, 3 * count.vertices);
          assert.equal(mesh.uvs!.length, 2 * count.vertices);
          assert.equal(mesh.indices!.length, 3 * count.triangles);
          assert.ok([...mesh.positions, ...mesh.normals!, ...mesh.uvs!].every(Number.isFinite));
          assert.ok(mesh.indices!.every((index: number): boolean => index >= 0 && index < count.vertices));
          for (let at: number = 0; at < mesh.normals!.length; at += 3)
            assert.ok(Math.abs(Math.hypot(mesh.normals![at]!, mesh.normals![at + 1]!, mesh.normals![at + 2]!) - 1) < 1e-9);
          assert.ok(Math.min(...areas(mesh)) > 0);
        }
      }
    }
  });

  test("gives equal buffers for the same plant and level", () => {
    assert.deepEqual(draw(growPlant(tree()), LEVELS[0]!), levels[0]);
  });

  test("draws a lone branch as the cone of its two radii, its flat sides within the tolerance", () => {
    const [trunk] = growPlant(tree()).branches;
    const lone: IAutoMoviePlantingState = { ...plant, branches: [trunk!], organs: [] };
    const { wood } = draw(lone, LEVELS[0]!);
    const drawn = (y: number): number =>
      Math.max(
        ...Array.from({ length: wood.positions.length / 3 }, (_: unknown, vertex: number) => point(wood, vertex))
          .filter((p): boolean => Math.abs(p.y - y) < 1e-9)
          .map((p): number => Math.hypot(p.x, p.z)),
      );
    assert.ok(Math.abs(drawn(0) - trunk!.radiusStart) < 1e-12);
    assert.ok(Math.abs(drawn(trunk!.end.y) - trunk!.radiusEnd) < 1e-12);
    // Every triangle's middle lies under the true cone, by the tolerance at most.
    for (let k: number = 0; k < wood.indices!.length; k += 3) {
      const corners: IAutoMovieVector3[] = [0, 1, 2].map((corner) => point(wood, wood.indices![k + corner]!));
      const at = (key: "x" | "y" | "z"): number => sum(corners.map((corner) => corner[key])) / 3;
      const share: number = at("y") / trunk!.end.y;
      if (share < 1e-9 || share > 1 - 1e-9) continue;
      const radius: number = trunk!.radiusStart + (trunk!.radiusEnd - trunk!.radiusStart) * share;
      const under: number = radius - Math.hypot(at("x"), at("z"));
      assert.ok(under > -1e-9 && under < LEVELS[0]!.tolerance + 1e-9, `${under}`);
    }
  });

  test("starts each side limb inside its parent", () => {
    const detail: IAutoMoviePlantingDetail = LEVELS[0]!;
    const planned = preparePlantingMesh({ plant, detail });
    assert.ok(planned.success);
    const { wood } = levels[0]!;
    const byId: Map<string, IAutoMoviePlantingBranch> = new Map(plant.branches.map((branch) => [branch.id, branch]));
    let vertex: number = 0;
    let checked: number = 0;
    for (const limb of planned.value.limbs) {
      const parent: IAutoMoviePlantingBranch | undefined = byId.get(limb.branches[0]!.parent ?? "");
      if (parent !== undefined) {
        ++checked;
        const length: number = apart(parent.start, parent.end);
        for (let side: number = 0; side < limb.sides; ++side) {
          const p: IAutoMovieVector3 = point(wood, vertex + side);
          const along: number =
            ((p.x - parent.start.x) * (parent.end.x - parent.start.x) +
              (p.y - parent.start.y) * (parent.end.y - parent.start.y) +
              (p.z - parent.start.z) * (parent.end.z - parent.start.z)) /
            length;
          const share: number = along / length;
          const off: number = Math.sqrt(Math.max(0, apart(p, parent.start) ** 2 - along ** 2));
          // Past the tip the parent closes as a sphere about it.
          const reach: number =
            share > 1 ? parent.radiusEnd : parent.radiusStart + (parent.radiusEnd - parent.radiusStart) * share;
          assert.ok((share > 1 ? apart(p, parent.end) : off) <= reach + 1e-9, limb.branches[0]!.id);
        }
      }
      vertex += limb.points.length * (limb.sides + 1) + (limb.rooted ? 2 : 1) * limb.sides;
    }
    assert.ok(checked > 10);
  });

  test("carries a branch on as the child at its tip that turns least, without a step", () => {
    const planned = preparePlantingMesh({ plant, detail: LEVELS[0]! });
    assert.ok(planned.success);
    const trunk = planned.value.limbs[0]!;
    assert.deepEqual(trunk.branches.map((branch) => branch.id), ["stem", "stem/lead", "stem/lead/lead", "stem/lead/lead/lead"]);
    // Each branch narrows as its own cone. At a joint the child is thinner than the
    // parent's end by the fork's ratio, and takes that up over one radius of it.
    const cone: number = Math.max(...trunk.branches.map(({ start, end, radiusStart, radiusEnd }) =>
      (radiusStart - radiusEnd) / apart(start, end)));
    const steepest: number = 1 - FORK + cone + 1e-12;
    for (let ring: number = 1; ring < trunk.radii.length; ++ring) {
      const slope: number = (trunk.radii[ring - 1]! - trunk.radii[ring]!) / apart(trunk.points[ring - 1]!, trunk.points[ring]!);
      assert.ok(slope >= 0 && slope <= steepest, `ring ${ring} slopes ${slope}, ${steepest} allowed`);
    }
    // A level that joins nothing sweeps each branch alone.
    const apartLimbs = preparePlantingMesh({ plant, detail: { ...LEVELS[0]!, joinDeg: 0 } });
    assert.ok(apartLimbs.success);
    assert.equal(apartLimbs.value.limbs.length, plant.branches.length);
  });

  test("falls in triangles from level to level and nests its branches and leaves", () => {
    for (const [index, level] of levels.entries()) {
      if (index === 0) continue;
      const finer = levels[index - 1]!;
      assert.ok(level.woodPlan.triangles + level.leafPlan.triangles < finer.woodPlan.triangles + finer.leafPlan.triangles);
      assert.ok(level.woodPlan.drawn.every((id: string): boolean => finer.woodPlan.drawn.includes(id)));
      assert.ok(level.leafPlan.drawn.every((id: string): boolean => finer.leafPlan.drawn.includes(id)));
      assert.ok(level.leafPlan.drawn.length > 0 && level.leafPlan.drawn.length < finer.leafPlan.drawn.length);
      // A kept leaf grows about its base, so the middle of its base stays.
      for (const [at, id] of level.leafPlan.drawn.entries())
        assert.ok(apart(point(level.leaves, 8 * at), point(levels[0]!.leaves, 8 * levels[0]!.leafPlan.drawn.indexOf(id))) < 1e-12);
    }
  });

  test("keeps the covered leaf area until growth meets its limit, and reports what is lost past it", () => {
    const whole: number = sum(areas(levels[0]!.leaves));
    for (const level of levels.slice(1)) {
      assert.ok(level.leafPlan.growth > 1 && level.leafPlan.growth < 3);
      assert.ok(Math.abs(sum(areas(level.leaves)) / whole - 1) < 1e-9);
      assert.ok(Math.abs(level.leafPlan.cover - 1) < 1e-12);
    }
    const bound = draw(plant, { ...LEVELS[2]!, maxOrganGrowth: 1.5 });
    assert.equal(bound.leafPlan.growth, 1.5);
    assert.ok(bound.leafPlan.cover < 1);
    assert.ok(Math.abs(sum(areas(bound.leaves)) / whole - bound.leafPlan.cover) < 1e-9);
  });

  test("covers the same silhouette from three sides, within a sixth at half the leaves and a third at a seventh", () => {
    // Cells of a 64 by 64 grid that a leaf's corner samples fall into.
    const cover = (mesh: IAutoMovieMesh, yaw: number): number => {
      const cells: Set<number> = new Set();
      for (let k: number = 0; k < mesh.indices!.length; k += 3) {
        const [a, b, c] = [0, 1, 2].map((corner) => point(mesh, mesh.indices![k + corner]!)) as [
          IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3,
        ];
        for (let i: number = 0; i <= 8; ++i)
          for (let j: number = 0; i + j <= 8; ++j) {
            const [u, v, w] = [i / 8, j / 8, (8 - i - j) / 8];
            const x: number = a.x * u + b.x * v + c.x * w;
            const y: number = a.y * u + b.y * v + c.y * w;
            const z: number = a.z * u + b.z * v + c.z * w;
            const across: number = x * Math.cos(yaw) + z * Math.sin(yaw);
            cells.add(Math.floor((across + 4) * 8) * 1000 + Math.floor((y + 1) * 8));
          }
      }
      return cells.size;
    };
    for (const yaw of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
      const full: number = cover(levels[0]!.leaves, yaw);
      // Fewer, larger leaves overlap differently, the more so the fewer remain.
      for (const [level, tolerance] of [[1, 1 / 6], [2, 1 / 3]] as const) {
        const share: number = cover(levels[level]!.leaves, yaw) / full;
        assert.ok(Math.abs(share - 1) < tolerance, `level ${level} covers ${share} of level 0`);
      }
    }
  });

  test("ranks leaves evenly, whatever their order", () => {
    const rows = Array.from({ length: 4000 }, (_: unknown, index: number) => ({ ...plant.organs[0]!.places[0]!, id: `stem:leaf#${index}` }));
    for (const share of [0.1, 0.5, 0.8]) {
      const planned = preparePlantingMesh({ plant: { ...plant, branches: [], organs: [{ id: "leaf", places: rows }] }, detail: { ...LEVELS[0]!, organShare: share } });
      assert.ok(planned.success);
      // Four standard deviations of 4,000 independent draws.
      assert.ok(Math.abs(planned.value.plan.parts[1]!.drawn.length / 4000 - share) < 4 * Math.sqrt((share * (1 - share)) / 4000));
    }
  });

  test("gives empty meshes for a dormant plant, no leaves for a bare one and a limb for a pruned branch", () => {
    const dormant = draw(growPlant(tree(5, { growth: { age: { stage: 0, onset: 0.2 } } })), LEVELS[0]!);
    assert.deepEqual([dormant.wood.positions, dormant.wood.indices, dormant.leaves.positions], [[], [], []]);
    const bare = draw(growPlant(tree(5, { organs: [] })), LEVELS[0]!);
    assert.deepEqual(bare.plan.parts.map(({ id }) => id), ["wood"]);
    const cut: IAutoMoviePlantingState = growPlant(
      tree(5, { growth: { within: { shape: { type: "box", width: 2, height: 2.5, depth: 2 }, at: { y: 0.25 } } } }),
    );
    assert.ok(cut.branches.some((branch): boolean => branch.pruned));
    const { wood } = draw(cut, LEVELS[0]!);
    assert.ok(Math.max(...wood.positions.filter((_: number, at: number): boolean => at % 3 === 1)) < 1.5 + 0.1);
  });

  test("draws every branch of a plant of 3,280", () => {
    const base: IAutoMoviePlantingDomain = tree();
    const large: IAutoMoviePlantingState = growPlant({
      ...base,
      growth: { ...base.growth, rounds: 8, age: { stage: 1, onset: 0 } },
      organs: [{ ...base.organs[0]!, minLevel: 6 }],
      budget: { maxBranches: 3280, maxOrgans: 100_000 },
    });
    assert.equal(large.branches.length, 3280);
    const { woodPlan, leafPlan } = draw(large, LEVELS[0]!);
    assert.equal(woodPlan.drawn.length, 3280);
    assert.equal(leafPlan.drawn.length, large.organs[0]!.places.length);
  });

  test("draws an organ whose mesh states points alone, and one with a normal of no direction", () => {
    const positions: number[] = [0, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0];
    const [place] = plant.organs[0]!.places;
    const drawn = (mesh: IAutoMovieMesh): IAutoMovieMesh =>
      draw(
        {
          ...plant,
          branches: [],
          organs: [{ id: "leaf", mesh, places: [{ ...place!, rotation: { x: 0, y: 0, z: 0, w: 1 } }] }],
        },
        LEVELS[0]!,
      ).leaves;
    const bare: IAutoMovieMesh = drawn({ positions, normals: null, uvs: null, indices: null, skin: null });
    assert.deepEqual(bare.indices, [0, 1, 2]);
    assert.deepEqual(bare.uvs, [0.5, 0, 1, 1, 0, 1]);
    for (let at: number = 0; at < 9; ++at)
      assert.ok(Math.abs(bare.normals![at]! - (at % 3 === 2 ? 1 : 0)) < 1e-15);
    const flat: IAutoMovieMesh = drawn({ positions, normals: [0, 0, 0, 0, 0, 1, 0, 0, 1], uvs: null, indices: null, skin: null });
    assert.ok([...flat.normals!].every(Number.isFinite));
  });

  test("refuses a tolerance and a ring spacing that are not positive", () => {
    for (const detail of [{ ...LEVELS[0]!, tolerance: 0 }, { ...LEVELS[0]!, ringSpacing: 0 }])
      assert.equal(meshPlanting({ plant, detail }).success, false);
  });

  test("preflights extreme ringSpacing and tiny positive tolerance without writing rings or throwing", () => {
    let startReads: number = 0;
    const baseBranch: IAutoMoviePlantingBranch = plant.branches[0]!;
    const singleBranch: IAutoMoviePlantingBranch = {
      ...baseBranch,
      id: "trunk",
      parent: null,
      level: 0,
      get start(): IAutoMovieVector3 {
        if (++startReads > 8) throw new Error("ring emission must not run on unrepresentable detail");
        return { x: 0, y: 0, z: 0 };
      },
      end: { x: 0, y: 1, z: 0 },
      radiusStart: 0.1,
      radiusEnd: 0.05,
    };
    const oneBranchPlant: IAutoMoviePlantingState = {
      ...plant,
      branches: [singleBranch],
      organs: [],
    };
    const tinySpacing = preparePlantingMesh({
      plant: oneBranchPlant,
      detail: { ...LEVELS[0]!, ringSpacing: Number.MIN_VALUE },
    });
    assert.equal(tinySpacing.success, false);
    assert.equal(tinySpacing.value, null);
    assert.equal(tinySpacing.errors[0]?.path, "$input.detail.ringSpacing");
    assert.ok(startReads <= 8);

    startReads = 0;
    const tinyTol = preparePlantingMesh({
      plant: oneBranchPlant,
      detail: { ...LEVELS[0]!, tolerance: Number.MIN_VALUE },
    });
    assert.equal(tinyTol.success, false);
    assert.equal(tinyTol.value, null);
    assert.equal(tinyTol.errors[0]?.path, "$input.detail.tolerance");
    assert.ok(startReads <= 8);
  });
});

describe("modelPlanting", () => {
  /** An apple of one triangle, of unit size. */
  const APPLE: IAutoMovieMesh = {
    positions: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0, 0.5, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: [0, 0, 1, 0, 0.5, 1],
    indices: [0, 1, 2],
    skin: null,
  };
  const [leaf] = tree().organs;
  const apple: IAutoMoviePlantingDomain = tree(5, {
    organs: [
      leaf!,
      { ...leaf!, id: "blossom", density: 6 },
      { ...leaf!, id: "fruit", density: 4, minLevel: 1, mesh: APPLE },
      { ...leaf!, id: "thorn", minLevel: 9 },
    ],
  });
  const red: IAutoMovieMaterial = {
    id: "apple-skin", name: null, baseColor: { r: 0.6, g: 0.02, b: 0.02, a: 1, hex: null }, metallic: 0, roughness: 0.4,
    emissive: null, opacity: 1, baseColorTexture: null,
  };

  test("gives an apple tree one part for its wood and one for each organ it bears", () => {
    const plant: IAutoMoviePlantingState = growPlant(apple);
    const result = modelPlanting({ id: "apple-tree", plant, detail: LEVELS[0]!, materials: { fruit: red } });
    assert.ok(result.success, JSON.stringify(result));
    const { model, plan } = result.value;
    assert.deepEqual(plan.parts.map(({ id }) => id), ["wood", "leaf", "blossom", "fruit", "thorn"]);
    // No branch is as deep as the thorn asks, so the model has no such part.
    assert.deepEqual(model.parts.map(({ id, material }) => [id, material]), [
      ["wood", null], ["leaf", null], ["blossom", null], ["fruit", "apple-skin"],
    ]);
    assert.deepEqual(model.materials, [red]);
    const fruit = model.parts[3]!.geometry;
    assert.ok(fruit.type === "mesh");
    assert.equal(fruit.mesh.positions.length, 9 * plant.organs[2]!.places.length);
  });
});
