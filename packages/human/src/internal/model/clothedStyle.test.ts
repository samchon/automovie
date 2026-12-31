import assert from "node:assert/strict";

import {
  AutoMovieArchetypeDressing,
  AutoMovieArchetypeGarmentDraft,
  AutoMovieArchetypeGarmentPiece,
} from "@automovie/archetypes";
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
import { AutoMovieHumanParameters } from "../../index";

// Two rigid patches on a closed measuring stand. All distances except its
// width are dyadic metres so the draw buffer can preserve zero extension.
const FABRIC: IAutoMovieGarmentFabric = {
  id: "synthetic", density: 1, thickness: 1 / 512, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0, friction: 0.5,
};

function panel(id: string, z: number, width: number, spacing?: number): AutoMovieArchetypeDressing.ILayer {
  return AutoMovieArchetypeDressing.layer({
    id, at: { x: 0, y: 0, z }, fabric: FABRIC, clearance: 1 / 256, stretch: 0, color: "#5f4678",
    garment: AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id,
      density: FABRIC.density,
      spacing,
      parts: [
        AutoMovieArchetypeGarmentPiece.patch({
          id, allowance: 0, grain: { x: 0, y: 1 }, shape: { type: "strip", width, length: 5 / 8 },
          placement: { translation: { x: 0, y: 0, z: 0 } },
        }),
      ],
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

function stack(wearer: IAutoMovieDressingSurface, layers: readonly AutoMovieArchetypeDressing.ILayer[]): IAutoMovieDressing {
  return AutoMovieArchetypeDressing.draft(undefined, {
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
  const { parameters, massKg } = AutoMovieHumanParameters.fromRecord({ sex: "male", measures: { stature: 1790 } });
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
    const layers: readonly AutoMovieArchetypeDressing.ILayer[] = [panel("lining", 1 / 128, 5 / 8), panel("shell", 1 / 64, 5 / 8)];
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

test("what the clothes cover is found once for every product that draws them", (): void => {
  const found: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute" && event.name === "human.covered") found.push(event.name);
    },
  });
  try {
    const layers = [panel("lining", 1 / 128, 5 / 8), panel("shell", 1 / 64, 5 / 8)];
    const dressed = compiler.model.product(stack(stand(1 / 2), layers), { type: "dressed" });
    const scene = compiler.model.product(stack(stand(1 / 2), layers), { type: "scene" });
    assert.ok(dressed.success && scene.success);
    assert.equal(found.length, 1);
    // A narrower stand is another wearer.
    assert.ok(compiler.model.product(stack(stand(1 / 4), layers), { type: "dressed" }).success);
    assert.equal(found.length, 2);
  } finally {
    compiler.close();
  }
});

test("a rigid turn carries broad panels spanning multiple skin faces without a new binding", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const body = stand(1 / 2);
    const answer = compiler.model.product(stack(body, [
      panel("lining", 1 / 128, 5 / 8), panel("shell", 1 / 64, 5 / 8),
    ]), { type: "fit" });
    assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors));
    const fit = answer.value;
    const buffers = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const rest = fit.update(body.positions, buffers, true);
    assert.ok(rest.success, JSON.stringify(rest));
    const flat = buffers.map((buffer) => buffer.slice());
    // A right angle about Y only permutes and negates the coordinates.
    // No single triangle of the stand spans either garment.
    function turn(points: ArrayLike<number>): number[] {
      return Array.from(points, (value, i) => i % 3 === 0 ? points[i + 2]! : i % 3 === 2 ? -points[i - 2]! : value);
    }
    const pose = turn(body.positions);
    const report = fit.update(pose, buffers, true);
    assert.ok(report.success, JSON.stringify(report));
    for (const [i, buffer] of buffers.entries())
      for (const [j, value] of turn(flat[i]!).entries())
        assert.ok(nclose(buffer[j]!, value, Number.EPSILON));
    assert.deepEqual(report.regions.map(({ name, success }) => [name, success]),
      [["lining", true], ["shell", true]]);
    // The quarter turn preserves the two areas of 1/4 m² and the three
    // dyadic gaps. Allow one binary64 step at a scale of one metre.
    for (const region of report.regions)
      assert.ok(nclose(region.required, 1 / 4, Number.EPSILON));
    for (const [i, gap] of [7 / 1024, 15 / 1024, 6 / 1024].entries())
      assert.ok(nclose(report.contacts![i]!.gap, gap, Number.EPSILON));
    const turned = buffers.map((buffer) => buffer.slice());
    for (const buffer of buffers) buffer.fill(100);
    assert.deepEqual(fit.update(pose.slice(), buffers, true), report);
    assert.deepEqual(buffers, turned);
    const bent = pose.slice();
    bent[0]! += 1 / 32;
    const lost = fit.update(bent, buffers, true);
    assert.equal(lost.success, false);
    assert.deepEqual(lost.findings, ["lining: cannot follow the skin."]);
    assert.deepEqual(fit.update(body.positions, buffers, true), rest);
    assert.deepEqual(buffers, flat);
    assert.deepEqual(fit.update(pose, buffers, true), report);
    assert.deepEqual(buffers, turned);
  } finally {
    compiler.close();
  }
});

test("stored dressing layers keep the panel stack, findings and colour independent across sessions", (): void => {
  const shared = AutoMovieCompiler.createSharedStore({ version: "garment-surfaces" });
  const body = stand(1 / 2);
  const inner = panel("lining", 1 / 128, 5 / 8);
  const outer = panel("shell", 1 / 64, 5 / 8);
  let placements = 0;
  function read(plies: number, color: string, damaged = false) {
    const compiler = new AutoMovieCompiler({
      shared, observe(event) {
        if (event.type === "execute" && event.name === "human.layers") ++placements;
      },
    });
    try {
      const { garment } = inner;
      assert.ok("pieces" in garment);
      const layers = [{
        ...inner, color,
        garment: { ...garment, pieces: garment.pieces.map((piece) => ({ ...piece, plies })) },
      }, outer];
      const declaration = { ...stack(body, layers), deviation: -1 / 256 };
      const result = compiler.model.product(declaration, { type: "fit" });
      assert.ok(result.value);
      assert.equal(result.success, !damaged);
      // The compiler publishes findings in lexicographic path order.
      if (!result.success) assert.deepEqual(result.errors.map(({ segments }) => segments), [
        ["coverage", "regions", 0], ["layers", 0, "color"],
      ]);
      assert.deepEqual(result.warnings?.map(({ segments }) => segments), [["deviation"]]);
      return result.value;
    } finally {
      compiler.close();
    }
  }
  try {
    const first = read(1, "#557788");
    const equal = read(1, "#558899");
    assert.equal(placements, 1);
    assert.notEqual(first.update, equal.update);
    assert.equal(first.layers[0]!.color.hex, "#557788");
    assert.equal(equal.layers[0]!.color.hex, "#558899");
    const lined = read(3, "#557788");
    assert.equal(placements, 2);
    assert.deepEqual(read(1, "invalid", true).layers.map(({ name }) => name), ["shell"]);
    const restored = read(1, "#557788");
    assert.equal(placements, 3);
    first.layers[0]!.positions.fill(100);
    function inspect(fit: typeof first) {
      const buffers = fit.layers.map(({ positions }) => new Float32Array(positions.length));
      const report = fit.update(body.positions, buffers, true);
      assert.ok(report.success, JSON.stringify(report));
      return { report, buffers };
    }
    const plain = inspect(restored);
    assert.deepEqual(inspect(first), plain);
    assert.deepEqual(inspect(equal), plain);
    const thicker = inspect(lined);
    assert.deepEqual(thicker.buffers, plain.buffers);
    // The lining's inner and outer faces each move 2/1024 m. The
    // shell-to-skin distance stays fixed. Allow one binary64 step at 1 m.
    for (const [i, gap] of [7, 15, 6].entries()) {
      assert.ok(nclose(plain.report.contacts![i]!.gap, gap / 1024, Number.EPSILON));
      assert.ok(nclose(thicker.report.contacts![i]!.gap, (i === 1 ? gap : gap - 2) / 1024, Number.EPSILON));
    }
  } finally {
    shared.close();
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

test("the layer after a rejected middle panel retains its identity, coverage and contacts through repair", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const body = stand(1 / 2);
    const first = panel("lining", 1 / 128, 5 / 8);
    const insert = panel("insert", 3 / 256, 5 / 8);
    const last = panel("shell", 1 / 64, 5 / 8);
    const rejected = { ...insert, color: "invalid" };
    function read(middle: AutoMovieArchetypeDressing.ILayer) {
      const result = compiler.model.product(stack(body, [first, middle, last]), { type: "fit" });
      assert.ok(result.value);
      const fit = result.value;
      const draw = fit.layers.map(({ positions }) => new Float32Array(positions.length));
      const report = fit.update(body.positions, draw, true);
      assert.ok(report.success, JSON.stringify(report));
      assert.deepEqual(report.regions.map(({ name, success }) => [name, success]),
        [["lining", true], ["shell", true]]);
      return {
        success: result.success, errors: result.success ? [] : result.errors,
        warnings: result.warnings ?? [], layers: fit.layers, report, draw,
      };
    }
    const before = read(rejected);
    assert.equal(before.success, false);
    assert.deepEqual(before.errors.map(({ segments }) => segments), [["layers", 1, "color"]]);
    assert.deepEqual(before.layers.map(({ name }) => name), ["lining", "shell"]);
    assert.deepEqual(before.report.contacts?.map(({ inner, outer }) => [inner, outer]),
      [[null, "lining"], [null, "shell"], ["lining", "shell"]]);
    const fixed = read(insert);
    assert.ok(fixed.success, JSON.stringify(fixed.errors));
    assert.deepEqual(fixed.layers.map(({ name }) => name), ["lining", "insert", "shell"]);
    assert.deepEqual(fixed.report.contacts?.map(({ inner, outer }) => [inner, outer]), [
      [null, "lining"], [null, "insert"], ["lining", "insert"],
      [null, "shell"], ["lining", "shell"], ["insert", "shell"],
    ]);
    assert.deepEqual([fixed.draw[0], fixed.draw[2]], before.draw);
    assert.deepEqual(read(rejected), before);
    assert.deepEqual(read(insert), fixed);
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
  function refusal(layers: readonly AutoMovieArchetypeDressing.ILayer[]) {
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
