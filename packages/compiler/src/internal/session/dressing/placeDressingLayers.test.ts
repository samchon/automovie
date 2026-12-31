import assert from "node:assert/strict";

import { AutoMovieCompilerCore } from "../../../core";
import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "../../../index";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryGarment, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolver,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { AutoMoviePhysicsDressing, AutoMoviePhysicsGarment } from "@automovie/physics";
import { test } from "vitest";

import { admitDressingLayers } from "./admitDressingLayers";
import { dressingScene } from "./dressingScene";
import { dressingProvider } from "./dressingProvider";

const surface: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {},
};
const layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> = {
  id: "patch", garment: { type: "reference", target: "garment", id: "cut" },
  fabric: { id: "synthetic", density: 1, thickness: 0.01, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5 },
  at: { x: 0, y: 0, z: 1 }, clearance: 0.01, stretch: 0,
};
const cut: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
  density: 1, holds: [], sites: [], folds: [], overlays: [],
  placements: { panel: {
    pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 },
  } },
  topology: {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
    masses: [1 / 6, 1 / 6, 1 / 6], seams: [], rims: [],
  },
};

test("a sewn layer keeps its particle order below a flat and a draped chart", (): void => {
  const folded: IAutoMovieGarmentCut = {
    ...cut, folds: [{ id: "roll", panel: "panel", points: [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }], degrees: 180 }],
  };
  const first: IAutoMovieGarmentCut = {
    ...folded,
    topology: {
      ...cut.topology!, particles: [2, 0, 3, 3, 0, 1], indices: [0, 1, 2, 3, 4, 5],
      masses: [1, 1, 1, 1], panels: Array<string>(6).fill("panel"),
      flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
        { x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
    },
  };
  const points: Float64Array = Float64Array.of(1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1);
  const reads: string[] = [];
  function check(under: Parameters<typeof AutoMoviePhysicsGarment.wear>[3]): void {
    assert.equal(under.length, 1);
    assert.deepEqual(Array.from(under[0]!.indices), [2, 0, 3, 3, 0, 1]);
    assert.deepEqual(Array.from(under[0]!.positions), Array.from(points));
    assert.equal(under[0]!.incidence, "indices");
  }
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(...[given, , , under]: Parameters<typeof AutoMoviePhysicsGarment.wear>): ReturnType<typeof AutoMoviePhysicsGarment.wear> {
      if (given === first) return { success: true, value: { positions: points, extension: 0 } };
      check(under);
      reads.push("wear");
      return { success: true, value: { positions: points.slice(0, 9), extension: 0 } };
    },
    prepareClearance(
      props: Parameters<typeof AutoMoviePhysicsGarment.prepareClearance>[0],
    ): ReturnType<typeof AutoMoviePhysicsGarment.prepareClearance> {
      check(props.under);
      reads.push("flat");
      return AutoMoviePhysicsGarment.prepareClearance(props);
    },
  };
  for (const next of [cut, folded]) {
    const result: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(
      surface, [layer, { ...layer, id: "outside" }], [first, next], {}, undefined, solver,
    );
    assert.equal(result.value.length, 2);
    assert.deepEqual(result.value[0]!.surface.mesh.indices, first.topology!.indices);
  }
  assert.deepEqual(reads, ["flat", "wear"]);
});

test("flat charts keep their material points and cannot overlap another layer", (): void => {
  const result: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(result.success);
  assert.deepEqual(result.value[0]!.surface.mesh.positions, [0, 0, 1, 1, 0, 1, 0, 1, 1]);

  assert.deepEqual(result.value[0]!.support, { fabric: layer.fabric, clearance: 0.01, stretch: 0 });
  assert.deepEqual(result.value[0]!.stance, []);
  const stance = [{ coordinate: { of: "leftUpperLeg", axis: "abduction" }, value: 30 }] as const;
  const open = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {}, undefined, undefined, stance);
  assert.deepEqual(open.value?.[0]!.stance, stance);
  const overlap: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(
    surface, [layer, { ...layer, id: "outer" }], [cut, cut], {},
  );
  assert.ok(!overlap.success);
  assert.equal(overlap.errors[0]!.kind, "uncertain");
});

test("a flat chart keeps the surface clearance finding and the solver's reason for each conflict", (): void => {
  const at = { x: 0, y: 0, z: 0 };
  const touching = AutoMoviePhysicsDressing.placeDressingLayers(surface, [{ ...layer, at }], [cut], {}, undefined, AutoMoviePhysicsGarment);
  assert.ok(!touching.success);
  const clear = AutoMoviePhysicsDressing.placeDressingLayers(
    { ...surface, positions: [0, 0, -1, 1, 0, -1, 0, 1, -1] }, [{ ...layer, at }], [cut], {}, undefined, AutoMoviePhysicsGarment,
  );
  assert.ok(clear.success);
  assert.deepEqual(touching.value[0]!.surface.mesh.positions, clear.value[0]!.surface.mesh.positions);
  const check = AutoMoviePhysicsGarment.prepareClearance({
    support: { wearer: surface, fabric: layer.fabric, clearance: layer.clearance },
    under: [], indices: cut.topology!.indices, count: cut.topology!.masses.length,
  });
  assert.ok(check.success);
  const conflicts = check.value(Float64Array.from(surface.positions));
  assert.ok(conflicts && conflicts.length > 0);
  assert.equal(touching.errors.length, conflicts.length);
  for (const [i, { reason, segments }] of touching.errors.entries()) {
    assert.deepEqual(segments, ["layers", 0]);
    assert.ok(reason.includes(conflicts[i]!.reason), reason);
    assert.match(reason, /surface clearance/u);
    assert.ok(reason.includes(layer.id), reason);
  }
});

for (const pitch of [-90, 90]) {
  test(`a flat chart turns about X by ${pitch} degrees with its outward normal`, (): void => {
    const tilted = { ...cut, placements: { panel: {
      ...cut.placements.panel!, turn: { x: pitch, y: 0, z: 0 },
    } } };
    const raised = { ...layer, at: { x: 0, y: 0, z: 2 } };
    const result = AutoMoviePhysicsDressing.placeDressingLayers(surface, [raised], [tilted], {});
    assert.ok(result.success);
    const mesh = result.value[0]!.surface.mesh;
    // A quarter turn sends +Y to ±Z and +Z to ∓Y. Allow binary64
    // roundoff for the quaternion products and addition at metre scale.
    const expected = [0, 0, 2, 1, 0, 2, 0, 0, pitch > 0 ? 3 : 1];
    for (const [i, value] of expected.entries())
      assert.ok(nclose(mesh.positions[i]!, value, 16 * Number.EPSILON));
    for (const row of [0, 3, 6])
      for (const [axis, value] of [0, pitch > 0 ? -1 : 1, 0].entries())
        assert.ok(nclose(mesh.normals![row + axis]!, value, 16 * Number.EPSILON));
  });
}

test("a chart turns in Y X Z order about its pivot before the wearer's left axis is applied", (): void => {
  const turned = { ...cut, placements: { panel: {
    pivot: { x: 1 / 4, y: 1 / 2 }, translation: { x: 1 / 2, y: -1 / 4, z: 1 / 8 },
    turn: { y: 90, x: 90, z: 90 },
  } } };
  // Three quarter turns map the chart axes to -X and +Z. Its outer
  // normal points up. Turning the support maps these axes to -Z and -X.
  for (const direction of [-1, 1]) {
    const wearer = {
      ...surface, pairs: [["a", "b"]] as const,
      joints: { a: { x: 0, y: 1, z: direction }, b: { x: 0, y: 0, z: -2 * direction } },
    };
    const result = AutoMoviePhysicsDressing.placeDressingLayers(wearer, [{ ...layer, at: { x: 0, y: 0, z: 4 } }], [turned], {});
    assert.ok(result.success);
    const mesh = result.value[0]!.surface.mesh;
    const x = direction * 3 / 8;
    const z = 4 + direction * 3 / 4;
    const expected = [x, -1 / 4, z, x, -1 / 4, z - direction, x - direction, -1 / 4, z];
    // Allow accumulated binary64 roundoff of three turns at the 4 m origin.
    for (const [i, value] of expected.entries()) {
      assert.ok(nclose(mesh.positions[i]!, value, 32 * Number.EPSILON));
      assert.ok(nclose(mesh.normals![i]!, i % 3 === 1 ? 1 : 0, 32 * Number.EPSILON));
    }
  }
});

for (const around of [undefined, "post", "missing"]) {
  test(`a single panel uses its declared ring, request ${around ?? "none"}`, (): void => {
    const compiler = new AutoMovieCompiler();
    const corners = [
      { x: -1 / 8, z: 1 / 16 }, { x: 1 / 8, z: 1 / 16 },
      { x: 1 / 8, z: -1 / 16 }, { x: -1 / 8, z: -1 / 16 },
    ];
    const garment: IAutoMovieGarmentDeclaration = {
      type: "garment", id: "strip", name: "strip", density: 1, spacing: 1 / 16, seams: [],
      pieces: [{
        id: "wrap", grain: { x: 0, y: 1 },
        placement: { translation: { x: 0, y: 0, z: 1 / 2 }, ...(around && { around }) },
        runs: [
          { x: -1 / 4, y: -1 / 16 }, { x: 1 / 4, y: -1 / 16 },
          { x: 1 / 4, y: 1 / 16 }, { x: -1 / 4, y: 1 / 16 },
        ].map((from, i) => ({ id: "edge" + i, from, allowance: 0, opening: "rim" })),
      }],
    };
    try {
      const dressing: IAutoMovieDressing = {
        type: "dressing", id: "cover",
        wearer: {
          type: "surface", joints: {},
          positions: [-1 / 4, 1 / 4].flatMap((y) => corners.flatMap(({ x, z }) => [x, y, z])),
          indices: [
            0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7,
            ...corners.flatMap((_, i) => {
              const j = (i + 1) % 4;
              return [i, j, j + 4, i, j + 4, i + 4];
            }),
          ],
          rings: { post: {
            points: corners.map((v) => ({ ...v, y: 0 })),
            line: [-1 / 4, 1 / 4].map((y) => ({ x: 0, y, z: 0 })),
            front: { x: 0, y: 0, z: 1 },
          } },
        },
        layers: [{
          id: layer.id, fabric: layer.fabric, clearance: layer.clearance,
          at: { x: 0, y: 0, z: 0 }, garment, stretch: 1, color: "#123456",
        }],
      };
      const result = compiler.model.product(dressing, { type: "layers" });
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(result.value?.map(({ id }) => id), ["patch"], JSON.stringify(errors));
      const points = result.value![0]!.surface.mesh.positions;
      const depth = points.filter((_, i) => i % 3 === 2);
      if (around === "missing") {
        assert.ok(!result.success);
        assert.match(errors.map(({ reason }) => reason).join(), /ring.*missing/u);
      } else {
        assert.ok(result.success, JSON.stringify(errors));
        // A strip twice as wide as the front of the post continues round
        // its sides. The same strip with no ring stands flat in front.
        if (around) assert.ok(Math.min(...depth) < Math.max(...depth));
        else for (const z of depth) assert.ok(nclose(z, 1 / 2, Number.EPSILON));
      }
      if (around === undefined) {
        const { placement, ...panel } = garment.pieces[0]!;
        const grouped: IAutoMovieGarmentDeclaration = {
          ...garment, pieces: [],
          groups: [{
            index: "i", count: { name: "bands", value: 1, least: 1, reason: "One band is required." },
            each: { pieces: [{ ...panel, id: "wrap{i}" }] },
          }],
        };
        const ask = (use: IAutoMovieDressing.ILayer["garment"]) => compiler.model.product({
          ...dressing, layers: [{
            ...dressing.layers[0]!, garment: use, placements: { wrap0: placement! },
          }],
        }, { type: "layers" });
        const inline = ask(grouped);
        assert.ok(inline.success);
        assert.deepEqual(inline.value[0]!.surface.mesh.positions, points);
        const ref = { type: "reference", target: "garment", id: grouped.id } as const;
        assert.ok(compiler.add(grouped).success);
        assert.deepEqual(ask(ref), inline);
        assert.ok(compiler.update({
          ...grouped, groups: [...grouped.groups!, {
            index: "j", count: { name: "extra", value: -1, least: 0, reason: "A nonnegative count." },
            each: { pieces: [{ ...panel, id: "extra{j}" }] },
          }],
        }).success);
        const broken = ask(ref);
        assert.ok(!broken.success);
        assert.deepEqual(broken.errors.map(({ segments, value }) => [segments.slice(0, 3), value]),
          [[["layers", 0, "garment"], -1]]);
        assert.deepEqual(broken.value?.[0]!.surface.mesh.positions, points);
        assert.ok(compiler.update(grouped).success);
        assert.deepEqual(ask(ref), inline);
      }
    } finally {
      compiler.close();
    }
  });
}

test("a head covering and both back layers name each branch crossing while remaining drawn", () => {
  const obstacle = (id: string, z: number) => ({
    id, closed: false,
    mesh: {
      positions: [0.2, 0.2, z - 0.25, 0.2, 0.2, z + 0.25, 0.6, 0.2, z],
      indices: [0, 1, 2], skin: null, uvs: null, normals: null,
    },
  });
  const wearer = {
    ...surface,
    joints: { head: { x: 0, y: 0, z: 2 }, chest: { x: 0, y: 0, z: 1 } },
    obstacles: [obstacle("branch/horn", 2), obstacle("branch/wing/sheet", 1)],
  };
  const garments = [
    { ...layer, id: "cap", at: { type: "joint", name: "head" } },
    { ...layer, id: "shirt", at: { type: "joint", name: "chest" } },
    { ...layer, id: "coat", at: { type: "joint", name: "chest", offset: { x: 0, y: 0, z: 0.1 } } },
  ] as const;
  const cuts = garments.map(() => cut);
  const result = AutoMoviePhysicsDressing.placeDressingLayers(wearer, garments, cuts, {});
  assert.ok(!result.success);
  assert.deepEqual(result.value.map(({ id }) => id), ["cap", "shirt", "coat"]);
  assert.deepEqual(result.errors.map(({ segments, reason }) => [segments[1], reason]), [
    [0, "The layer crosses branch/horn."],
    [1, "The layer crosses branch/wing/sheet."],
    [2, "The layer crosses branch/wing/sheet."],
  ]);
  assert.ok(AutoMoviePhysicsDressing.placeDressingLayers({ ...wearer, obstacles: [obstacle("branch/clear", 3)] }, garments, cuts, {}).success);
  const near = AutoMoviePhysicsDressing.placeDressingLayers({ ...wearer, obstacles: [obstacle("branch/near", 2.255)] }, garments, cuts, {});
  assert.ok(!near.success && near.errors.length === 1);
  assert.match(near.errors[0]!.reason, /branch\/near.*needs 0\.01 m/);
});

const flap = {
  id: "branch/flap", closed: false,
  mesh: {
    positions: [0.2, 0.2, 1.75, 0.2, 0.2, 2.25, 0.6, 0.2, 2],
    indices: [0, 1, 2], skin: null, uvs: null, normals: null,
  },
};

test("a supplied wearer keeps independent obstacles through the public query and reports ambiguous names", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const supplied = (obstacles: readonly (typeof flap)[]) => compiler.model.product({
      type: "dressing", id: "trial", layers: [], wearer: { type: "surface", ...surface, obstacles },
    }, { type: "wearer" });
    const result = supplied([flap]);
    assert.ok(result.success);
    assert.deepEqual(result.value.obstacles, [flap]);
    const invalid = supplied([flap, flap, { ...flap, id: "other", mesh: { ...flap.mesh, indices: [0, 1, 3] } }]);
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map(({ segments }) => segments.slice(-2)), [["obstacles", 1], ["obstacles", 2]]);
    assert.deepEqual(supplied([]).value?.obstacles ?? [], []);
  } finally {
    compiler.close();
  }
});

test("a moving obstacle invalidates clearance alone on both resting and translated garments", () => {
  const wearer = { ...surface, obstacles: [flap] };
  const layers = [
    { ...layer, color: "#ffffff" },
    { ...layer, id: "outer", at: { x: 0, y: 0, z: 1.1 }, color: "#000000" },
  ];
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(wearer, layers, [cut, cut], {});
  assert.ok(placed.success);
  const fit = AutoMoviePhysicsDressing.bindDressingFit(wearer, layers, placed.value, undefined);
  assert.ok(fit.success);
  const buffers = layers.map(() => new Float32Array(9));
  const update: (skin: ArrayLike<number>, buffers: Float32Array[], contacts: boolean,
    obstacles?: ReadonlyMap<string, number[]>) => ReturnType<typeof fit.value.update> = fit.value.update;
  for (const dy of [0, 1, 0]) {
    const skin = Array.from(surface.positions, (v, i) => i % 3 === 1 ? v + dy : v);
    const points = flap.mesh.positions.map((v, i) => i % 3 === 1 ? v + dy : v);
    const current = new Map([[flap.id, points]]);
    const clear = update(skin, buffers, false, current);
    assert.ok(clear.success);
    const draw = buffers.map((buffer) => buffer.slice());
    for (let j = 2; j < points.length; j += 3) points[j]! -= 1;
    const crossed = update(skin, buffers, false, current);
    assert.equal(crossed.success, false);
    assert.deepEqual(crossed.findings, ["patch: The layer crosses branch/flap.", "outer: The layer crosses branch/flap."]);
    assert.deepEqual(buffers, draw);
    assert.deepEqual(update(skin, buffers, false, current), crossed);
    for (const missing of [undefined, new Map([["other", points]]), new Map([[flap.id, points.slice(3)]])]) {
      const result = update(skin, buffers, false, missing);
      assert.ok(!result.success);
      assert.match(result.findings!.join(), /branch\/flap/u);
    }
    for (let j = 2; j < points.length; j += 3) points[j]! += 1;
    assert.deepEqual(update(skin, buffers, false, current), clear);
    assert.deepEqual(buffers, draw);
  }
});

test("a folded or closing piece goes to the shell solver", (): void => {
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  const folded: IAutoMovieGarmentCut = {
    ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }],
  };
  let worn: IAutoMovieGarmentCut | undefined;
  let fastened: readonly string[] | undefined;
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(given, support) {
      worn = given;
      fastened = support.fastened;
      return { success: false, value: null, errors: [{
        domain: "archetype", kind: "parameter", severity: "error", archetype: "patch", axis: "solve",
        path: "solve", value: null, feasible: null, expected: "a call", reason: "seen", fix: "none",
      }] };
    },
  };
  const result = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [folded], {}, undefined, solver);
  assert.equal(worn, folded);
  assert.equal(fastened, undefined);
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /seen/);
  const site = { panel: "panel", point: { x: 0, y: 0 } };
  const buttoned: IAutoMovieGarmentCut = { ...cut, closures: [{ id: "button", left: site, right: site }] };
  AutoMoviePhysicsDressing.placeDressingLayers(surface, [{ ...layer, fastened: ["button"] }], [buttoned], {}, undefined, solver);
  assert.equal(worn, buttoned);
  assert.deepEqual(fastened, ["button"]);
});

test("a garment that does not come to rest is worn beside what is told of it", (): void => {
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  const folded: IAutoMovieGarmentCut = {
    ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }],
  };
  const count: number = folded.topology!.masses.length;
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear: () => ({
      success: false,
      value: { positions: Float64Array.from({ length: 3 * count }, (_, i) => i), extension: 0 },
      errors: [{
        domain: "archetype", kind: "parameter", severity: "error", archetype: "patch", axis: "at",
        path: "at", value: null, feasible: null, expected: "a rest", reason: "still moves", fix: "none",
      }],
    }),
  };
  const result = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [folded], {}, undefined, solver);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ reason }) => reason), ["at: still moves"]);
  assert.equal(result.value?.length, 1);
  const first: number = folded.topology!.particles[0]!;
  assert.deepEqual([...result.value![0]!.surface.mesh.positions].slice(0, 3), [3 * first, 3 * first + 1, 3 * first + 2]);
});

test("the reduced support joins only the declared edge of a split wearer", () => {
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  const folded = { ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }] };
  const counts: number[] = [];
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(_cut, { wearer }) {
      const indices = Array.from(wearer.indices);
      const [a, b, c, d, e, f] = indices;
      assert.equal(wearer.indices.length, 6);
      assert.notEqual(c, f);
      assert.equal(a === e, b === d);
      counts.push(new Set(indices).size);
      return { success: false, value: null, errors: [] };
    },
  };
  // One unused row precedes two triangles. Their coincident edge has two
  // render copies and the same local ids in both source domains.
  for (const shared of [false, true, false]) {
    const sources = [0, 1, 1, 0].map((id, i) => ({ domain: shared || i < 2 ? "a" : "b", id }));
    const wearer = {
      positions: [3, 3, 3, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, -1],
      indices: [1, 2, 3, 5, 4, 6], joints: {},
      physicalVertices: { sources, vertices: [null, 0, 1, null, 3, 2, null] },
    };
    const result = AutoMoviePhysicsDressing.placeDressingLayers(wearer, [layer], [folded], {}, undefined, solver);
    assert.equal(result.value.length, 0);
  }
  assert.deepEqual(counts, [6, 4, 6]);
});

test("the solver meets a coarser skin and keeps its deviation as further clearance", (): void => {
  // A flat square of many vertices has the shape of a few.
  const side: number = 16;
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let i: number = 0; i <= side; ++i) for (let k: number = 0; k <= side; ++k) {
    positions.push(i / side, k / side, 0);
    if (i === side || k === side) continue;
    const a: number = i * (side + 1) + k;
    indices.push(a, a + side + 1, a + 1, a + 1, a + side + 1, a + side + 2);
  }
  const rings = { sheet: {
    points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }],
    line: [{ x: 0.5, y: 0.5, z: 0 }, { x: 0.5, y: 0.5, z: 1 }], front: { x: 0, y: 1, z: 0 },
  } };
  const dense: IAutoMovieModelProducts["wearer"] = { positions, indices, joints: {}, rings };
  let support: Parameters<typeof AutoMoviePhysicsGarment.wear>[1] | undefined;
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(_cut, given) {
      support = given;
      return { success: false, value: null, errors: [] };
    },
  };
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  AutoMoviePhysicsDressing.placeDressingLayers(dense, [layer], [{ ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }] }],
    {}, undefined, solver);
  assert.ok(support);
  assert.ok(support.wearer.positions.length < dense.positions.length / 2, `${support.wearer.positions.length}`);
  assert.deepEqual(support.wearer.joints, dense.joints);
  assert.deepEqual(support.wearer.rings, rings);
  assert.equal(support.clearance, layer.clearance + AutoMovieGeometryGarment.WEARER_DEVIATION);
  assert.equal(support.deviation, AutoMovieGeometryGarment.WEARER_DEVIATION);
});

test("a dressing states how far the skin that bears its cloth leaves the drawn one", (): void => {
  // A shallow bowl of positive Gaussian curvature: its middle lies 5 mm under its corners
  // and 2.5 mm under its edges, so reducing to the boundary alone errs by more than 0.01 mm
  // and stays within 5 mm.
  const side: number = 16;
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let i: number = 0; i <= side; ++i) for (let k: number = 0; k <= side; ++k) {
    const u: number = i / side - 0.5;
    const v: number = k / side - 0.5;
    positions.push(i / side, k / side, 0.01 * (u * u + v * v));
    if (i === side || k === side) continue;
    const a: number = i * (side + 1) + k;
    indices.push(a, a + side + 1, a + 1, a + 1, a + side + 1, a + side + 2);
  }
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  const folded: IAutoMovieGarmentCut = { ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }] };
  function place(deviation?: number) {
    let support: Parameters<typeof AutoMoviePhysicsGarment.wear>[1] | undefined;
    const solver: typeof AutoMoviePhysicsGarment = {
      ...AutoMoviePhysicsGarment,
      wear(_cut, given) {
        support = given;
        return { success: true, value: { positions: new Float64Array(9), extension: 0 } };
      },
    };
    const { warnings = [] } = AutoMoviePhysicsDressing.placeDressingLayers(
      { positions, indices, joints: {} }, [layer, { ...layer, id: "outer" }], [folded, folded], {}, undefined, solver, [], deviation,
    );
    return {
      vertices: support!.wearer.positions.length / 3, clearance: support!.clearance,
      deviation: support!.deviation, warnings,
    };
  }
  const [close, wide] = [place(0.00001), place(0.005)];
  assert.ok(close.vertices > wide.vertices, `${close.vertices} is not above ${wide.vertices}`);
  assert.deepEqual([close.clearance, wide.clearance], [layer.clearance + 0.00001, layer.clearance + 0.005]);
  assert.deepEqual([close.deviation, wide.deviation], [0.00001, 0.005]);
  assert.deepEqual([close.warnings, wide.warnings], [[], []]);
  assert.equal(place(0).clearance, layer.clearance);
  // What is no distance is told once for the dressing, and the garments hang all the same.
  const usual = place();
  const { warnings, ...rest } = place(-0.001);
  assert.deepEqual({ ...rest, warnings: [] }, usual);
  assert.deepEqual(warnings.map(({ kind, segments, severity }) => [kind, segments, severity]),
    [["range", ["deviation"], "warning"]]);
});

test("the solver takes the gravity and the time of a layer only where they are stated", (): void => {
  const given: Parameters<typeof AutoMoviePhysicsGarment.wear>[1][] = [];
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(_cut, support) {
      given.push(support);
      return { success: true, value: { positions: new Float64Array(9), extension: 0 } };
    },
  };
  const line = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }];
  const folded: IAutoMovieGarmentCut = { ...cut, folds: [{ id: "roll", panel: "panel", points: line, degrees: 180 }] };
  const stated = { gravity: { x: 0, y: -1.62, z: 0 }, moves: { stitches: 0.1, weight: 2 } };
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer, { ...layer, ...stated, id: "outer" }], [folded, folded], {}, undefined, solver);
  assert.deepEqual(given.map((one) => ["gravity" in one, "moves" in one]), [[false, false], [true, true]]);
  assert.deepEqual([given[1]!.gravity, given[1]!.moves], [stated.gravity, stated.moves]);
  // What the layer keeps of its support is the cloth, not how it was brought to rest.
  assert.deepEqual(Object.keys(placed.value![1]!.support), ["fabric", "clearance", "stretch"]);
});

test("a layer without a place leaves the ones outside it on the person", (): void => {
  const outer = {
    ...layer, id: "outer", at: { x: 0, y: 0, z: 2 }, fabric: { ...layer.fabric, id: "felt", thickness: 0.02 }, color: "#00ff00",
  };
  const layers = [{ ...layer, color: "#ff0000" }, { ...layer, id: "loose", color: "#0000ff" }, outer];
  // Its triangles are sewn to nothing that could be placed.
  const loose: IAutoMovieGarmentCut = { ...cut, topology: null };
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, layers, [cut, loose, cut], {});
  assert.ok(!placed.success);
  assert.deepEqual(placed.errors.map(({ segments }) => segments), [["layers", 1]]);
  assert.deepEqual(placed.value!.map(({ id, support }) => [id, support.fabric.id]), [["patch", "synthetic"], ["outer", "felt"]]);
  const fit = AutoMoviePhysicsDressing.bindDressingFit(surface, layers, placed.value!, undefined);
  assert.ok(fit.success);
  assert.deepEqual(fit.value.layers.map(({ name, color }) => [name, color]),
    [["patch", { r: 1, g: 0, b: 0, a: 1, hex: "#ff0000" }], ["outer", { r: 0, g: 1, b: 0, a: 1, hex: "#00ff00" }]]);
  // A layer that was left out before is still counted by the findings on the others.
  const later = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layers[0]!, { ...outer, index: 2 }], [cut, loose], {});
  assert.ok(!later.success);
  assert.deepEqual(later.errors.map(({ segments }) => segments), [["layers", 2]]);
});

test("a garment without a colour or a region without a garment leaves the others bound", (): void => {
  const layers = [{ ...layer, color: "#ff0000" }, { ...layer, id: "outer", at: { x: 0, y: 0, z: 2 } }];
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, layers, [cut, cut], {});
  assert.ok(placed.success);
  const fit = AutoMoviePhysicsDressing.bindDressingFit(surface, layers, placed.value, {
    standoff: { minimum: 0, maximum: 1 }, regions: [{ name: "hand", by: ["glove"], parts: [] }],
  });
  assert.ok(!fit.success);
  assert.deepEqual(fit.errors.map(({ segments }) => segments), [["layers", 1, "color"], ["coverage", "regions", 0]]);
  assert.deepEqual(fit.value?.layers.map(({ name }) => name), ["patch"]);
});

test("a layer publishes the resolved origin of its landmark and offset", (): void => {
  const panel: IAutoMovieGarmentCut = { ...cut, topology: {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
      { x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
    panels: Array<string>(6).fill("panel"), particles: [2, 0, 3, 3, 0, 1], indices: [0, 1, 2, 3, 4, 5],
    masses: [1 / 3, 1 / 6, 1 / 6, 1 / 3], seams: [], rims: [],
  } };
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, [{
    ...layer, at: { type: "section", name: "waist", offset: { x: 1, y: 0, z: 0 } },
  }], [panel], { waist: { x: 0, y: 2, z: 1 } });
  assert.ok(placed.success);
  const piece = placed.value[0]!;
  assert.deepEqual(piece.origin, { x: 1, y: 2, z: 1 });
  assert.equal(piece.surface.mesh.positions[3], 2);
});

test("a held opening shifts the solver origin once even when the waist section is open", () => {
  const waist = { x: 0.125, y: 0.75, z: 0 };
  const given = { ...layer, at: waist };
  const heights: number[] = [];
  const solver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    wear(_cut, support) {
      heights.push(support.at.y);
      assert.equal(support.deviation, AutoMovieGeometryGarment.WEARER_DEVIATION);
      assert.equal(support.clearance, given.clearance + AutoMovieGeometryGarment.WEARER_DEVIATION);
      const positions = Float64Array.of(0, 0, 1, 1, 0, 1, 0, 1, 1);
      return { success: true, value: { positions, extension: 0 } };
    },
  };
  // Two cuts with different rises put their openings 80 and 60 mm below the waist.
  for (const [level, height] of [[-0.08, 0.67], [-0.06, 0.69]] as const) {
    const held: IAutoMovieGarmentCut = {
      ...cut, holds: [{ opening: "waist", level }],
      folds: [{ id: "roll", panel: "panel", points: [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }], degrees: 180 }],
    };
    const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, [given], [held], {}, undefined, solver);
    assert.ok(!placed.success);
    assert.deepEqual(placed.errors.map(({ kind }) => kind), ["closure"]);
    const origin = placed.value![0]!.origin;
    assert.ok(nclose(origin.y, height, Number.EPSILON));
    assert.equal(heights.at(-1), origin.y);
    assert.equal(placed.value![0]!.support.clearance, given.clearance);
    assert.ok(placed.errors[0]!.reason.includes(`Centre (0.125, ${origin.y}, 0) m.`));
    assert.match(placed.errors[0]!.reason, /First break at rows 1, 2 .*degree 1, excluded incident triangles 0/u);
  }
  assert.equal(heights.length, 2);
});

test("held layers share one wearer triangle selection and retain separate support refusals", (): void => {
  let reads = 0;
  const wearer: IAutoMovieModelProducts["wearer"] = {
    ...surface,
    get indices() {
      ++reads;
      return surface.indices;
    },
  };
  const held: IAutoMovieGarmentCut = { ...cut, holds: [{ opening: "waist" }] };
  assert.ok(AutoMoviePhysicsDressing.placeDressingLayers(wearer, [layer], [cut], {}).success);
  assert.equal(reads, 0);
  const result = AutoMoviePhysicsDressing.placeDressingLayers(wearer, [
    { ...layer, at: { x: 0, y: 0.25, z: 0 } },
    { ...layer, id: "outer", at: { x: 0, y: 0.75, z: 0 } },
  ], [held, held], {});
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments, kind }) => [segments, kind]), [
    [["layers", 0], "closure"], [["layers", 1], "closure"],
  ]);
  assert.equal(reads, 1);
});

test("cloth support admission reports independent errors by layer", (): void => {
  const errors: ReturnType<typeof admitDressingLayers> = admitDressingLayers([
    { ...layer, clearance: 0, stretch: -1 }, { ...layer, color: "bad" },
  ]);
  assert.deepEqual(errors[0]!.segments, ["layers", 0, "clearance"]);
  assert.deepEqual(errors[1]!.segments, ["layers", 0, "stretch"]);
  assert.equal(errors[2]!.kind, "duplicate");
  assert.deepEqual(errors[3]!.segments, ["layers", 1, "color"]);
  const materials = admitDressingLayers([0, -1].map((friction, index) => ({
    ...layer, id: String(index), fabric: { ...layer.fabric, friction },
  })));
  assert.deepEqual(materials.map(({ segments }) => segments), [
    ["layers", 1, "fabric", "friction"],
  ]);
});

test("fit verifies the drawn rigid translation and rejects deformation or rounding", (): void => {
  const placed: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(placed.success);
  const fit: ReturnType<typeof AutoMoviePhysicsDressing.bindDressingFit> = AutoMoviePhysicsDressing.bindDressingFit(
    surface, [{ ...layer, color: "#ff0000" }], placed.value, undefined,
  );
  assert.ok(fit.success);
  const draw: Float32Array = new Float32Array(9);
  const posed: number[] = Array.from(surface.positions, (value: number): number => value + 2);
  fit.value.layers[0]!.positions.fill(20);
  assert.ok(fit.value.update(posed, [draw]).success);
  assert.deepEqual([...draw], [2, 2, 3, 3, 2, 3, 2, 3, 3]);
  posed[0] = 1;
  assert.equal(fit.value.update(posed, [draw]).success, false);
  const offset: number = AutoMovieGeometryMath.pow(2, 25);
  const collapsed = fit.value.update(Array.from(surface.positions, (value: number): number => value + offset), [draw]);
  assert.equal(collapsed.success, false);
  assert.match(collapsed.findings![0]!, /collapsed/);
  assert.equal(fit.value.update(surface.positions, []).success, false);
  // Whatever is not drawn says why.
  const long = fit.value.update([...Array.from(surface.positions), 0], [draw]);
  assert.deepEqual([long.success, long.findings], [false, ["The posed skin has 10 numbers, and the neutral one 9."]]);
  const short = fit.value.update(surface.positions, [new Float32Array(3)]);
  assert.match(short.findings!.join(), /: its buffer has 3 numbers in place of 9\.$/u);
});

test("only distinct rounded poses need separate narrow phase checks", () => {
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(placed.success);
  // Bounds overlap in all three axes, but the coplanar corners are disjoint.
  const skin = [0.9, 0.9, 1, 1.9, 0.9, 1, 0.9, 1.9, 1];
  let checks = 0;
  const fit = AutoMoviePhysicsDressing.bindDressingFit(
    { ...surface, positions: skin }, [{ ...layer, color: "#ff0000" }], placed.value,
    undefined, undefined, undefined, {
      ...AutoMoviePhysicsGarment,
      prepareClearance(props) {
        ++checks;
        return AutoMoviePhysicsGarment.prepareClearance(props);
      },
    },
  );
  assert.ok(fit.success);
  const buffer = new Float32Array(9);
  // A drawing translated a metre on each axis differs in every coordinate
  // from both the neutral drawing and the one two metres along Z.
  const previous = Float32Array.from(placed.value[0]!.surface.mesh.positions, (value) => value + 1);
  for (let i = 0; i < 3; ++i) {
    buffer.set(previous);
    assert.ok(fit.value.update(skin, [buffer]).success);
    assert.deepEqual(buffer, Float32Array.from(placed.value[0]!.surface.mesh.positions));
  }
  assert.equal(checks, 1);
  const shifted = skin.map((point, i) => i % 3 === 2 ? point + 2 : point);
  assert.ok(fit.value.update(shifted, [buffer]).success);
  assert.equal(checks, 2);
  const expected = buffer.slice();
  buffer.set(previous);
  assert.ok(fit.value.update([...shifted], [buffer]).success);
  assert.deepEqual(buffer, expected);
  assert.equal(checks, 2);
  for (let i = 2; i < shifted.length; i += 3) shifted[i]! += 1;
  assert.ok(fit.value.update(shifted, [buffer]).success);
  assert.equal(checks, 3);
  assert.notDeepEqual(buffer, expected);
  // A closed tetrahedron whose top face lies at z = 1 so the garment at z = 1 touches its surface.
  const touching = AutoMoviePhysicsDressing.bindDressingFit(
    {
      ...surface,
      positions: [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0],
      indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
    },
    [{ ...layer, color: "#ff0000" }],
    placed.value, undefined, undefined, undefined, AutoMoviePhysicsGarment,
  );
  assert.ok(touching.success);
  assert.equal(touching.value.update([0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0], [buffer]).success, false);
});

test("a measured patch follows a turned skin and rejects excessive directional stretch", (): void => {
  const placed: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(placed.success);
  const fit: ReturnType<typeof AutoMoviePhysicsDressing.bindDressingFit> = AutoMoviePhysicsDressing.bindDressingFit(
    surface, [{ ...layer, color: "#ff0000", stretch: 0.25 }], placed.value, undefined,
  );
  assert.ok(fit.success);
  const draw: Float32Array = new Float32Array(9);
  assert.ok(fit.value.update([0, 0, 0, 0, 0, -1.25, 0, 1, 0], [draw]).success);
  assert.deepEqual([...draw], [1, 0, 0, 1, 0, -1.25, 1, 1, 0]);
  assert.equal(fit.value.update([0, 0, 0, 0, 0, -1.5, 0, 1, 0], [draw]).success, false);
  assert.equal(fit.value.update([0, 0, 0, 1, 0, 0, 0.75, 1, 0], [draw]).success, false);
  assert.equal(fit.value.update([0, 0, 0, 0, 0, 0, 0, 1, 0], [draw]).success, false);
});

test("dressing scenes draw the solids of a layer at their sites, each with its own material", (): void => {
  const placed: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(placed.success);
  const [patch] = placed.value;
  const none = { x: 0, y: 0, z: 0 };
  const worn: typeof patch = { ...patch!, cut: {
    ...patch!.cut,
    topology: { ...patch!.cut.topology!, sites: [{
      type: "face", id: "corner", side: "outer", normal: "z", particles: [0, 1, 2], weights: [1, 0, 0], along: [1, 0],
    }] },
    solids: [{
      id: "stud", site: "corner", mass: 0.001, radius: 0.005, line: [none, none],
      material: {
        id: "metal", name: "metal", baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 1, roughness: 0.4,
        emissive: null, opacity: 1, baseColorTexture: null,
      },
      forms: [{
        geometry: { type: "primitive", shape: { type: "sphere", radius: 0.01 } },
        transform: { translation: { x: 0, y: 0, z: 0.01 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      }],
    }],
  } };
  const scene: ReturnType<typeof dressingScene> = dressingScene("outfit", [layer], {
    body: [], layers: [worn], coverage: [], report: null,
  });
  assert.deepEqual(scene.parts.map(({ id, material }) => [id, material]), [["layer.patch", null], ["layer.patch/stud", "layer.patch/stud"]]);
  assert.deepEqual(scene.materials.map(({ id }) => id), ["layer.patch/stud"]);
  // The first corner of the patch lies at z = 1, and the stud 1 cm out of it.
  const { x, y, z } = scene.parts[1]!.transform!.translation;
  assert.ok(AutoMovieGeometryMath.hypot(x, y, z - 1.01) < 1e-9);
  // Closing a stop carries the solid to that stop's place on the cloth.
  const travelling: typeof patch = {
    ...worn,
    support: { ...worn.support, fastened: ["top"] },
    cut: {
      ...worn.cut,
      topology: {
        ...worn.cut.topology!,
        sites: [{
          type: "face", id: "corner", side: "outer", normal: "z", particles: [0, 1, 2], weights: [1, 0, 0], along: [1, 0],
          stops: [{ closure: "top", particles: [0, 1, 2], weights: [0, 0, 1], along: [1, 0] }],
        }],
      },
    },
  };
  const shut: ReturnType<typeof dressingScene> = dressingScene("outfit", [layer], {
    body: [], layers: [travelling], coverage: [], report: null,
  });
  const top = shut.parts[1]!.transform!.translation;
  assert.ok(AutoMovieGeometryMath.hypot(top.x, top.y - 1, top.z - 1.01) < 1e-9);
});

test("dressing scenes keep static skin and garment meshes separate and detach draw colours", (): void => {
  const placed: ReturnType<typeof AutoMoviePhysicsDressing.placeDressingLayers> = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(placed.success);
  const scene: ReturnType<typeof dressingScene> = dressingScene("outfit", [{ ...layer, color: "#ff0000" }], {
    body: [{ positions: Array.from(surface.positions), indices: [0, 1, 2], uvs: null, normals: null, skin: null }],
    layers: placed.value, coverage: [], report: null,
  });
  assert.equal(scene.id, "outfit");
  assert.equal(scene.parts[0]!.id, "body.0");
  const chart: typeof scene.parts[number] = scene.parts[1]!;
  assert.equal(chart.id, "layer.patch");
  assert.equal(chart.geometry.type, "mesh");
  assert.deepEqual(chart.geometry.mesh.colors, [1, 0, 0, 1, 0, 0, 1, 0, 0]);
  chart.geometry.mesh.positions[0] = 42;
  assert.equal(placed.value[0]!.surface.mesh.positions[0], 0);
  assert.equal(placed.value[0]!.surface.mesh.colors, undefined);
});

test("reuses immutable human.layers placement across equal inputs and recolor while rebuilding fit closures, preserving warnings, and re-executing on physical edits", (): void => {
  const sewnPanel = (id: string, z: number): IAutoMovieGarmentDeclaration => ({
    type: "garment",
    id,
    name: id,
    density: layer.fabric.density,
    spacing: 0.1,
    pieces: (["front", "back"] as const).map((pieceId) => ({
      id: pieceId,
      grain: { x: 0, y: 1 },
      placement: {
        translation: { x: 0, y: 0, z: pieceId === "front" ? z : -z },
        turn: { y: pieceId === "front" ? 0 : 180 },
      },
      runs: [
        { id: "waist", from: { x: 0.15, y: 0 }, allowance: 0, opening: "waist" },
        { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
        { id: "hem", from: { x: -0.15, y: -0.2 }, allowance: 0, opening: "hem" },
        { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
      ],
    })),
    seams: ([["left", "right"], ["right", "left"]] as const).map(([a, b]) => ({
      id: a,
      a: [{ panel: "front", edge: a, from: 0, to: 1 }],
      b: [{ panel: "back", edge: b, from: 1, to: 0 }],
    })),
  });
  let wearCalls: number = 0;
  const wear: IAutoMovieGarmentSolver["wear"] = (given, support) => {
    ++wearCalls;
    const topology = given.topology!;
    const positions: Float64Array = new Float64Array(3 * topology.masses.length);
    for (const [row, id] of topology.particles.entries()) {
      const flat = topology.flat[row]!;
      positions[3 * id] = support.at.x + flat.x;
      positions[3 * id + 1] = support.at.y + flat.y;
      positions[3 * id + 2] = support.at.z + support.clearance;
    }
    return {
      success: true,
      value: { positions, extension: 0 },
      warnings: [{
        domain: "archetype",
        kind: "parameter",
        severity: "warning",
        archetype: given.name,
        axis: "settle",
        path: "settle",
        value: null,
        feasible: null,
        expected: "settled",
        reason: `synthetic-warning-${given.name}`,
        fix: "none",
      }],
    };
  };
  // Install the actual placement queries with this garment solver. The compiler's
  // built-in provider and any other compiler in the process retain their own solver.
  const generator: IAutoMovieCompilerGenerator = {
    products: { testCloth: ["fit"] } as IAutoMovieCompilerGenerator["products"],
    install(registry) {
      const read = dressingProvider({ ...AutoMoviePhysicsGarment, wear }).install({
        register: (definition) => registry.register({ ...definition, name: "cloth." + definition.name }),
      });
      return (request) => ({
        product: ((input: { readonly dressing: IAutoMovieDressing }) =>
          read(request).product(input.dressing, { type: "fit" })) as never,
      });
    },
  };
  const layerExecutions: string[] = [];
  let reductions: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    generators: [generator],
    observe: (event): void => {
      if (event.type !== "execute") return;
      if (event.name === "cloth.human.layers") layerExecutions.push(event.name);
      if (event.name === "cloth.human.bearing") ++reductions;
    },
  });
  const fit = (dressing: IAutoMovieDressing) =>
    compiler.model.product({ type: "testCloth", id: "cloth", dressing } as never, { type: "fit" });
  const baseWearer = {
    type: "surface" as const,
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1],
    indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
    joints: {},
  };
  const makeDressing = (overrides?: {
    readonly color?: string;
    readonly thickness?: number;
    readonly clearance?: number;
    readonly shiftZ?: number;
    /** Slack of the outer layer alone. Absent: that of both. */
    readonly outer?: number;
  }): IAutoMovieDressing => {
    const color: string = overrides?.color ?? "#124155";
    const thickness: number = overrides?.thickness ?? 0.001;
    const clearance: number = overrides?.clearance ?? 0.001;
    const shiftZ: number = overrides?.shiftZ ?? 0;
    return {
      type: "dressing",
      id: "sewn-reuse",
      deviation: -0.001,
      wearer: {
        ...baseWearer,
        positions: baseWearer.positions.map((v, i) => (i % 3 === 2 ? v + shiftZ : v)),
      },
      layers: [
        {
          id: "inner",
          garment: sewnPanel("inner", 0.2),
          fabric: { ...layer.fabric, thickness },
          at: { x: 0, y: 0, z: 0.2 },
          clearance,
          stretch: 0.5,
          color,
        },
        {
          id: "outer",
          garment: sewnPanel("outer", 0.4),
          fabric: { ...layer.fabric, thickness },
          at: { x: 0, y: 0, z: 0.4 },
          clearance: overrides?.outer ?? clearance,
          stretch: 0.5,
          color,
        },
      ],
    };
  };
  try {
    const first = fit(makeDressing());
    const equal = fit(makeDressing());
    const recolored = fit(makeDressing({ color: "#145c78" }));
    assert.ok(first.success, first.success ? "" : JSON.stringify(first.errors));
    assert.ok(equal.success, equal.success ? "" : JSON.stringify(equal.errors));
    assert.ok(recolored.success, recolored.success ? "" : JSON.stringify(recolored.errors));
    assert.equal(layerExecutions.length, 1);
    assert.equal(wearCalls, 2);
    // Distinct fit/update closures per request and distinct display colours.
    assert.notEqual(first.value, equal.value);
    assert.notEqual(first.value.update, equal.value.update);
    assert.notEqual(first.value.update, recolored.value.update);
    assert.equal(first.value.layers[0]!.color.hex, "#124155");
    assert.equal(recolored.value.layers[0]!.color.hex, "#145c78");
    // Warnings from both deviation admission and solver wear survive reuse.
    for (const result of [first, equal, recolored]) {
      const reasons: string[] = (result.warnings ?? []).map(({ reason }) => reason);
      assert.ok(reasons.some((reason) => reason.includes("synthetic-warning-inner")));
      assert.ok(reasons.some((reason) => reason.includes("synthetic-warning-outer")));
      assert.ok((result.warnings ?? []).some(({ segments }) => segments.at(-1) === "deviation"));
    }

    // Fabric edit re-executes human.layers and wears both sewn layers once more.
    assert.ok(fit(makeDressing({ thickness: 0.002 })).success);
    assert.equal(layerExecutions.length, 2);
    assert.equal(wearCalls, 4);

    // Support edit re-executes human.layers and wears both sewn layers once more.
    assert.ok(fit(makeDressing({ clearance: 0.003 })).success);
    assert.equal(layerExecutions.length, 3);
    assert.equal(wearCalls, 6);

    // An edit of the outer layer leaves the inner one as it is worn, with its warnings.
    const outer = fit(makeDressing({ outer: 0.004 }));
    assert.ok(outer.success);
    assert.ok((outer.warnings ?? []).some(({ reason, segments }) =>
      reason.includes("synthetic-warning-inner") && segments.join(".") === "layers.0"));
    assert.equal(layerExecutions.length, 4);
    assert.equal(wearCalls, 7);
    // One wearer is reduced once for all its dressings.
    assert.equal(reductions, 1);

    // Geometry edit re-executes human.layers and wears both sewn layers once more.
    assert.ok(fit(makeDressing({ shiftZ: 0.01 })).success);
    assert.equal(layerExecutions.length, 5);
    assert.equal(wearCalls, 9);

    assert.equal(reductions, 2);
  } finally {
    compiler.close();
  }
});

test("failing diagnostic poses run fresh clearance without a diagnostic cache, respect touching, and never clobber partial refusals", (): void => {
  // Closed tetrahedron with top face at z = 1 so the garment at z = 1 fails clearance with findings.
  const tetra: IAutoMovieModelProducts["wearer"] = {
    positions: [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0],
    indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
    joints: {},
  };
  const outer = { ...layer, id: "outer", at: { x: 0, y: 0, z: 1.02 }, clearance: 0.03, color: "#00ff00" };
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(surface, [layer, outer], [cut, cut], {});
  assert.ok(placed.success);
  let clearanceCalls: number = 0;
  const spySolver: typeof AutoMoviePhysicsGarment = {
    ...AutoMoviePhysicsGarment,
    prepareClearance(props) {
      ++clearanceCalls;
      return AutoMoviePhysicsGarment.prepareClearance(props);
    },
  };
  const fit = AutoMoviePhysicsDressing.bindDressingFit(
    tetra,
    [{ ...layer, color: "#ff0000" }, outer],
    placed.value,
    undefined,
    undefined,
    undefined,
    spySolver,
  );
  assert.ok(fit.success);

  const skinNeutral: number[] = Array.from(tetra.positions);
  const drawNeutral1 = [new Float32Array(9), new Float32Array(9)];
  const neutral1 = fit.value.update(skinNeutral, drawNeutral1, false);
  assert.equal(neutral1.success, false);
  assert.ok((neutral1.findings?.length ?? 0) > 0);
  assert.equal(neutral1.contacts, undefined);
  assert.equal(clearanceCalls, 2);

  // Caller mutations never leak into subsequent failing diagnostic calls.
  const expectedNeutralDraw0: Float32Array = drawNeutral1[0]!.slice();
  const expectedNeutralFindings: readonly string[] = [...neutral1.findings!];
  drawNeutral1[0]!.fill(99);
  (neutral1.findings as string[]).push("caller-mutation");

  const drawNeutral2 = [new Float32Array(9), new Float32Array(9)];
  const neutral2 = fit.value.update([...skinNeutral], drawNeutral2, false);
  assert.equal(clearanceCalls, 4);
  assert.deepEqual(drawNeutral2[0], expectedNeutralDraw0);
  assert.deepEqual(neutral2.findings, expectedNeutralFindings);
  assert.equal(neutral2.contacts, undefined);

  // Partial refusal (wrong buffer length) rejects immediately without running clearance.
  const partial = fit.value.update(skinNeutral, [new Float32Array(3), new Float32Array(9)], false);
  assert.equal(partial.success, false);
  assert.equal(clearanceCalls, 4);

  // Touching mode reports contacts on a failing pose.
  const withContacts = fit.value.update(skinNeutral, [new Float32Array(9), new Float32Array(9)], true);
  assert.equal(clearanceCalls, 6);
  assert.ok(Array.isArray(withContacts.contacts) && withContacts.contacts.length > 0);
});

test("cloth and wearer findings survive together across dressing products and edits", () => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (type === "execute" && (name === "human.layers" || name === "garment.cut")) work.push(name);
    },
  });
  try {
    for (const type of ["layers", "fit", "dressed", "scene"] as const) {
      for (const [badCloth, badSkin] of [[true, true], [true, false], [false, true], [false, false], [true, true]] as const) {
        const declaration: IAutoMovieDressing = {
          type: "dressing", id: "trial",
          wearer: { type: "surface", positions: Array.from(surface.positions), indices: [0, 1, badSkin ? 8 : 2], joints: {} },
          layers: badCloth ? [{
            id: "patch", garment: { type: "reference", target: "garment", id: "missing" },
            fabric: layer.fabric, at: { x: 0, y: 0, z: 1 }, clearance: 0.01, stretch: -1, color: "#123456",
          }] : [],
        };
        const result = type === "layers" ? compiler.model.product(declaration, { type })
          : type === "fit" ? compiler.model.product(declaration, { type })
          : type === "dressed" ? compiler.model.product(declaration, { type })
          : compiler.model.product(declaration, { type });
        const errors = result.success ? [] : result.errors;
        // Public findings are ordered by authored path, independently of
        // the order in which support admission and cutting report them.
        assert.deepEqual(errors.map(({ segments }) => segments.slice(-3)), [
          ...(badCloth ? [["layers", 0, "garment"], ["layers", 0, "stretch"]] : []),
          ...(badSkin ? [["wearer", "indices", 2]] : []),
        ], type);
        if (badSkin) assert.equal(result.value, null);
        if (!badCloth && !badSkin && type === "layers") assert.deepEqual(result.value, []);
        assert.deepEqual(work, []);
      }
    }
  } finally {
    compiler.close();
  }
});

test("fit and the dressed draw count a face once when any one of its corners is selected", () => {
  const neutral = {
    positions: [...Array.from(surface.positions), 2, 0, 0, 3, 0, 0, 2, 1, 0],
    indices: [0, 1, 2, 3, 4, 5],
    joints: { bottom: { x: 0, y: -1, z: 0 }, top: { x: 0, y: 2, z: 0 } },
  };
  const declared = [{ ...layer, color: "#ff0000" }];
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(neutral, declared, [cut], {});
  assert.ok(placed.success);
  const coverage: NonNullable<IAutoMovieDressing["coverage"]> = {
    standoff: { minimum: 0.5, maximum: 1.5 },
    regions: [{ name: "front", by: ["patch"], parts: [{
      bounds: [{ type: "beyond", from: ["bottom"], to: ["top"], share: 0 }],
    }] }],
  };
  for (const [vertices, required, uncovered] of [
    [[0], 0.5, 0], [[1], 0.5, 0], [[2], 0.5, 0], [[5], 0.5, 0.5],
    [[], 0, 0], [undefined, 1, 0.5], [[0], 0.5, 0],
  ] as const) {
    const fit = AutoMoviePhysicsDressing.bindDressingFit(neutral, declared, placed.value, coverage, vertices);
    assert.ok(fit.success);
    const drawn = AutoMoviePhysicsDressing.coverDressing({ neutral, declared, placed: placed.value, coverage, vertices });
    const buffers = [new Float32Array(9)];
    const first = fit.value.update(neutral.positions, buffers);
    const region = first.regions[0]!;
    assert.deepEqual([region.required, region.uncovered, region.unresolved], [required, uncovered, 0]);
    assert.equal(region.reason, required === 0 ? "No measurable required area." : null);
    assert.equal(first.success, required > 0 && uncovered === 0);
    assert.equal(drawn.success, first.success);
    assert.deepEqual(drawn.value.report, first);
    buffers[0]!.fill(0);
    assert.deepEqual(fit.value.update(neutral.positions, buffers), first);
    assert.deepEqual(buffers[0], Float32Array.from(fit.value.layers[0]!.positions));
  }
});

test("a shared store keeps anatomical measurement distinct from an absent provider", () => {
  const shared = AutoMovieCompiler.createSharedStore({ version: "dressing-provider", capacity: 1024 * 1024 });
  using full = new AutoMovieCompiler({ shared });
  using core = new AutoMovieCompilerCore({ shared });
  const dressing: IAutoMovieDressing = {
    type: "dressing", id: "flat", layers: [],
    wearer: { type: "surface", positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {} },
  };
  const first = full.model.product(dressing, { type: "garmentMeasurements" });
  const other = core.model.product(dressing, { type: "garmentMeasurements" });
  assert.ok(!first.success && !other.success);
  assert.match(other.errors[0]!.reason, /anatomical measurement provider/u);
  assert.notEqual(first.errors[0]!.reason, other.errors[0]!.reason);
  assert.deepEqual(full.model.product(dressing, { type: "garmentMeasurements" }), first);
});

test("empty ring support is named and other placed layers survive", () => {
  const ring = {
    line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    points: [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: -1, y: 0, z: 0 }],
    front: { x: 0, y: 0, z: 1 }, faces: [],
  };
  const placed = AutoMoviePhysicsDressing.placeDressingLayers(
    { ...surface, rings: { cuff: ring } },
    [layer, { ...layer, id: "second", at: { x: 0, y: 0, z: 2 } }],
    [cut, { ...cut, placements: { panel: { ...cut.placements.panel!, around: "cuff" } } }], {},
  );
  assert.ok(!placed.success);
  assert.ok(placed.errors.some(({ reason }) => reason.includes("cuff") && reason.includes("faces")));
  assert.equal(placed.value?.[0]?.id, layer.id);
});
