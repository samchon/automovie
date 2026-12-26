import assert from "node:assert/strict";

import { AutoMovieArchetypeDressing as Dressing, AutoMovieArchetypePatch as Patch } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentFabric,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { takeHumanProduct } from "../../executable/takeHumanProduct";
import { AutoMovieHumanParameters as Human } from "../../index";

// Two rigid patches on a closed measuring stand. All distances except its
// width are dyadic metres so the draw buffer can preserve zero extension.
const FABRIC: IAutoMovieGarmentFabric = {
  id: "synthetic", density: 1, thickness: 1 / 512, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0,
};

function panel(id: string, z: number, width: number, spacing?: number): Dressing.ILayer {
  return Dressing.layer({
    id, at: { x: 0, y: 0, z }, fabric: FABRIC, clearance: 1 / 256, stretch: 0, color: "#5f4678",
    garment: Patch.draft(undefined, {
      density: FABRIC.density, spacing,
      cut: {
        id, allowance: 0, grain: { x: 0, y: 1 }, shape: { type: "strip", width, length: 5 / 8 },
        placement: { translation: { x: 0, y: 0, z: 0 } },
      },
    }),
  });
}

/** The two front triangles span the measured breadth and half a metre in height. */
function stand(width: number): IAutoMovieDressingSurface {
  const x: number = width / 2;
  const positions: number[] = [];
  for (const z of [0, -1 / 8]) positions.push(-x, -0.25, z, x, -0.25, z, x, 0.25, z, -x, 0.25, z);
  return {
    type: "surface", positions,
    indices: [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1,
      1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0,
    ],
    joints: {
      left: { x, y: 0.25, z: 0 }, right: { x: -x, y: 0.25, z: 0 },
      back: { x: 0, y: 0.25, z: -1 / 8 },
    },
    pairs: [["left", "right"]],
  };
}

function stack(wearer: IAutoMovieDressingSurface, layers: readonly Dressing.ILayer[]): IAutoMovieDressing {
  return Dressing.draft(undefined, {
    id: "stack", wearer, layers,
    coverage: {
      standoff: { minimum: 1 / 256, maximum: 1 / 32 },
      regions: ["lining", "shell"].map((name) => ({
        name, by: [name], parts: [{ bounds: [
          { type: "beyond" as const, from: ["back"], to: ["left", "right"], share: 1 },
        ] }],
      })),
    },
  });
}

function span(lines: readonly IAutoMovieHumanSharedSkeleton.ILine[]): number {
  const stations = lines.flatMap((line) => line.stations);
  const left = stations.find(({ joints }) => joints.includes("leftUpperArm"));
  const right = stations.find(({ joints }) => joints.includes("rightUpperArm"));
  assert.ok(left && right && left.position.x > right.position.x);
  return left.position.x - right.position.x;
}

test("two shoulder designs size the same layered stand and preserve its coverage through direct seeks", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const { parameters, massKg } = Human.fromRecord({ sex: "male", measures: { stature: 1790 } });
  function measure(input: IAutoMovieHumanParameters): IAutoMovieModelProducts.ISkinPreparation {
    const read = compiler.model.product({
      type: "skin", id: "trial", detail: "coordinates",
      human: { type: "human", id: "model", parameters: input, massKg },
    }, { type: "skinPreparation" });
    if (!read.success) assert.fail(JSON.stringify(read.errors));
    assert.deepEqual(read.warnings ?? [], []);
    return read.value;
  }
  try {
    const base = measure(parameters);
    const broad = measure({ ...parameters, design: { targets: [
      { name: "shoulderBreadth", reference: "neutral", ratio: 1.05 },
    ] } });
    assert.notEqual(base.identity, broad.identity);
    assert.ok(base.bind && broad.bind);
    assert.ok(span(broad.bind) > span(base.bind));
    assert.ok(span(broad.skeleton.centerlines) > span(base.skeleton.centerlines));
    const ordinary = base.parameters.body.anatomy.biacromialBreadth;
    const wider = broad.parameters.body.anatomy.biacromialBreadth;
    assert.ok(ordinary && wider && wider > ordinary);
    const layers: readonly Dressing.ILayer[] = [panel("lining", 1 / 128, 5 / 8), panel("shell", 1 / 64, 5 / 8)];
    for (const breadth of [ordinary, wider]) {
      const width: number = breadth / 1000;
      const surface = stand(width);
      const declaration = stack(surface, layers);
      const dressed = compiler.model.product(declaration, { type: "dressed" });
      if (!dressed.success) assert.fail(JSON.stringify(dressed.errors));
      assert.deepEqual(dressed.warnings ?? [], []);
      assert.ok(dressed.value.report?.success);
      assert.deepEqual(dressed.value.coverage, [0, 1].map((triangle) => ({
        mesh: "body.0", triangle, layers: ["lining", "shell"],
      })));
      const binding = compiler.model.product(declaration, { type: "fit" });
      if (!binding.success) assert.fail(JSON.stringify(binding.errors));
      const fit = binding.value;
      assert.deepEqual(fit.layers.map(({ name }) => name), ["lining", "shell"]);
      const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
      function seek(z: number) {
        const posed = Array.from(surface.positions, (v, i) => i % 3 === 2 ? v + z : v);
        const report = fit.update(posed, draw, true);
        assert.ok(report.success, JSON.stringify(report));
        assert.deepEqual(report.regions.map(({ name }) => name), ["lining", "shell"]);
        // Both triangles occupy less than one square metre. Allow one unit
        // of binary64 roundoff at that scale when summing the two areas.
        for (const region of report.regions) {
          assert.ok(region.success && region.required > 0);
          assert.ok(nclose(region.required, width / 2, Number.EPSILON));
          assert.equal(region.uncovered, 0);
          assert.equal(region.unresolved, 0);
        }
        // Subtract half the two touching thicknesses from the plane spacing.
        assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]),
          [[null, "lining"], [null, "shell"], ["lining", "shell"]]);
        for (const [index, gap] of [7 / 1024, 15 / 1024, 6 / 1024].entries())
          assert.ok(nclose(report.contacts![index]!.gap, gap, Number.EPSILON));
        for (const [index, buffer] of draw.entries())
          for (let i = 2; i < buffer.length; i += 3)
            assert.ok(nclose(buffer[i]!, z + (index + 1) / 128, Number.EPSILON));
        return { report, draw: draw.map((buffer) => buffer.slice()) };
      }
      const direct = seek(1 / 8);
      seek(-1 / 8);
      assert.equal(fit.update(surface.positions, draw.slice(1)).success, false);
      seek(0);
      assert.deepEqual(seek(1 / 8), direct);
      const posed = compiler.model.product({
        ...declaration, stance: [{ coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 35 }],
      }, { type: "dressed" });
      if (!posed.success) assert.fail(JSON.stringify(posed.errors));
      assert.deepEqual(posed.warnings?.map(({ segments }) => segments), [["stance"]]);
      assert.deepEqual(posed.value, dressed.value);
    }
  } finally {
    compiler.close();
  }
});

test("a neutral update cannot certify the initial placement of every requested layer", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const surface = stand(1 / 2);
    const lining = panel("lining", 1 / 128, 5 / 8);
    const shell = panel("shell", 1 / 64, 5 / 8);
    const badge = { ...panel("badge", 1 / 32, 1 / 8), color: "red", stretch: -1 };
    const answer = compiler.model.product(stack(surface, [lining, shell, badge]), { type: "fit" });
    assert.ok(!answer.success && answer.value);
    assert.deepEqual(answer.errors.map(({ segments, reason }) => [segments, reason]), [
      [["layers", 2, "color"], "Invalid garment support."],
      [["layers", 2, "stretch"], "Invalid garment support."],
    ]);
    assert.throws(() => takeHumanProduct("the fitted sports set", answer, true),
      (error: unknown) => error instanceof Error && error.cause === answer);
    const fit = answer.value;
    assert.deepEqual(fit.layers.map(({ name }) => name), ["lining", "shell"]);
    const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const report = fit.update(surface.positions, draw, true);
    assert.ok(report.success, JSON.stringify(report));
    assert.deepEqual(report.regions.map(({ name, success }) => [name, success]),
      [["lining", true], ["shell", true]]);
    assert.deepEqual(report.contacts?.map(({ inner, outer, gap }) => [inner, outer, gap * 1024]), [
      [null, "lining", 7], [null, "shell", 15], ["lining", "shell", 6],
    ]);
    assert.deepEqual(fit.update(surface.positions, draw, true), report);
  } finally {
    compiler.close();
  }
});

test("an uncovered neutral stand retains both rounded stretch failures and all contacts", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const surface = stand(3 / 4);
    const answer = compiler.model.product(stack(surface, [
      panel("lining", 1 / 128, 5 / 8, 1 / 8), panel("shell", 1 / 64, 5 / 8, 1 / 8),
    ]), { type: "fit" });
    if (!answer.success) assert.fail(JSON.stringify(answer.errors));
    const fit = answer.value;
    const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const report = fit.update(surface.positions, draw, true);
    assert.equal(report.success, false);
    assert.deepEqual(report.findings, [
      "lining: collapsed or overstretched draw triangle.",
      "shell: collapsed or overstretched draw triangle.",
    ]);
    assert.deepEqual(report.regions.map(({ name, success }) => [name, success]),
      [["lining", false], ["shell", false]]);
    // The half-metre front extends 1/16 m beyond each side of either strip.
    for (const region of report.regions) {
      assert.ok(nclose(region.required, 3 / 8, Number.EPSILON));
      assert.ok(nclose(region.uncovered, 1 / 16, Number.EPSILON));
      assert.equal(region.unresolved, 0);
    }
    assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]),
      [[null, "lining"], [null, "shell"], ["lining", "shell"]]);
    const { contacts, ...plain } = report;
    assert.deepEqual(fit.update(surface.positions, draw), plain);
    assert.deepEqual(fit.update(surface.positions, draw, true), { ...plain, contacts });
  } finally {
    compiler.close();
  }
});

test("a layered stand reports an undersized lining, missing shell and rounded stretch separately", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const surface = stand(1 / 2);
  function refusal(layers: readonly Dressing.ILayer[]) {
    const result = compiler.model.product(stack(surface, layers), { type: "dressed" });
    assert.ok(!result.success && result.value && result.value.report && !result.value.report.success);
    assert.deepEqual(result.errors[0]!.segments, ["coverage"]);
    return result.value.report;
  }
  try {
    const narrow = refusal([panel("lining", 1 / 128, 1 / 8), panel("shell", 1 / 64, 5 / 8)]);
    assert.deepEqual(narrow.regions.map(({ success }) => success), [false, true]);
    // A 1/8 m strip leaves 3/8 m of the half-metre front uncovered.
    assert.ok(nclose(narrow.regions[0]!.uncovered, 3 / 16, Number.EPSILON));
    assert.equal(narrow.regions[0]!.unresolved, 0);
    const missing = refusal([panel("lining", 1 / 128, 5 / 8)]);
    assert.deepEqual(missing.regions.map(({ success }) => success), [true, false]);
    assert.match(missing.regions[1]!.reason!, /No layer/u);
    // Interior chart vertices cannot all survive binary32 rounding at zero stretch.
    const rounded = refusal([panel("lining", 1 / 128, 5 / 8, 1 / 8), panel("shell", 1 / 64, 5 / 8, 1 / 8)]);
    assert.deepEqual(rounded.regions.map(({ success }) => success), [true, true]);
    assert.deepEqual(rounded.findings?.map((message) => message.split(":")[0]), ["lining", "shell"]);
    assert.ok(rounded.findings?.every((message) => message.includes("overstretched")));
  } finally {
    compiler.close();
  }
});
