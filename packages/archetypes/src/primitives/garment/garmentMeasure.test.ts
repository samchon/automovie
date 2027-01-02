import { AutoMovieCompilerModel } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieDressingSurface,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { rectanglePiece } from "../../internal/test/garment/rectanglePiece";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentDraft } from "./AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "./AutoMovieArchetypeGarmentMeasure";

it("evaluates symbolic figure formulas, functions and references in authored order", () => {
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "formulas",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [
        AutoMovieArchetypeGarmentMeasure.figure("sum", AutoMovieArchetypeGarmentMeasure.sum([0.1, 0.2, 0.3])),
        AutoMovieArchetypeGarmentMeasure.figure("difference", AutoMovieArchetypeGarmentMeasure.difference(0.5, 0.175)),
        AutoMovieArchetypeGarmentMeasure.figure("product", AutoMovieArchetypeGarmentMeasure.product([2, 0.15, 0.5])),
        AutoMovieArchetypeGarmentMeasure.figure("quotient", AutoMovieArchetypeGarmentMeasure.quotient(0.3, 0.4)),
        AutoMovieArchetypeGarmentMeasure.figure("power", AutoMovieArchetypeGarmentMeasure.power(2, 3)),
        AutoMovieArchetypeGarmentMeasure.figure("least", AutoMovieArchetypeGarmentMeasure.least([0.3, 0.1, 0.2])),
        AutoMovieArchetypeGarmentMeasure.figure("most", AutoMovieArchetypeGarmentMeasure.most([0.3, 0.1, 0.2])),
        AutoMovieArchetypeGarmentMeasure.figure("leastBy", AutoMovieArchetypeGarmentMeasure.leastBy([
          { by: 2, value: 0.4 },
          { by: 1, value: 0.2 },
          { by: 3, value: 0.9 },
        ])),
        AutoMovieArchetypeGarmentMeasure.figure("tan", AutoMovieArchetypeGarmentMeasure.tan(45)),
        AutoMovieArchetypeGarmentMeasure.figure("sin", AutoMovieArchetypeGarmentMeasure.sin(30)),
        AutoMovieArchetypeGarmentMeasure.figure("cos", AutoMovieArchetypeGarmentMeasure.cos(60)),
        AutoMovieArchetypeGarmentMeasure.figure("asin", AutoMovieArchetypeGarmentMeasure.asin(0.5)),
        AutoMovieArchetypeGarmentMeasure.figure("acos", AutoMovieArchetypeGarmentMeasure.acos(0.5)),
        AutoMovieArchetypeGarmentMeasure.figure("atan", AutoMovieArchetypeGarmentMeasure.atan(1)),
        AutoMovieArchetypeGarmentMeasure.figure("sqrt", AutoMovieArchetypeGarmentMeasure.sqrt(0.16)),
        AutoMovieArchetypeGarmentMeasure.figure("cbrt", AutoMovieArchetypeGarmentMeasure.cbrt(0.027)),
        AutoMovieArchetypeGarmentMeasure.figure("ln", AutoMovieArchetypeGarmentMeasure.ln(AutoMovieArchetypeGarmentMeasure.exp(1))),
        AutoMovieArchetypeGarmentMeasure.figure("exp", AutoMovieArchetypeGarmentMeasure.exp(0)),
        AutoMovieArchetypeGarmentMeasure.figure("floor", AutoMovieArchetypeGarmentMeasure.floor(2.75)),
        AutoMovieArchetypeGarmentMeasure.figure("wrapped", AutoMovieArchetypeGarmentMeasure.formula(0.25)),
        AutoMovieArchetypeGarmentMeasure.figure("wrappedSum", AutoMovieArchetypeGarmentMeasure.formula(AutoMovieArchetypeGarmentMeasure.sum([0.2, 0.3]))),
        AutoMovieArchetypeGarmentMeasure.figure("double", AutoMovieArchetypeGarmentMeasure.product(["sum", 2])),
      ],
    }],
  });
  const cut = cutGarment(garment);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const values = cut.value.solution;
  const pairs: readonly (readonly [string, number])[] = [
    ["sum", 0.6],
    ["difference", 0.325],
    ["product", 0.15],
    ["quotient", 0.75],
    ["power", 8],
    ["least", 0.1],
    ["most", 0.3],
    ["leastBy", 0.2],
    ["tan", 1],
    ["sin", 0.5],
    ["cos", 0.5],
    ["asin", 30],
    ["acos", 60],
    ["atan", 45],
    ["sqrt", 0.4],
    ["cbrt", 0.3],
    ["ln", 1],
    ["exp", 1],
    ["floor", 2],
    ["wrapped", 0.25],
    ["wrappedSum", 0.5],
    ["double", 1.2],
  ];
  for (const [id, expected] of pairs)
    assert.ok(nclose(values[id]!, expected, 1e-12), `${id}: ${values[id]} != ${expected}`);
});

it("solves an unknown to a stated run length and reads a valid limit without findings", () => {
  const piece: IAutoMovieGarmentDeclaration.IPiece = {
    id: "strip",
    grain: { x: 1, y: 0 },
    placement: { translation: { x: 0, y: 0, z: 0 } },
    runs: [
      { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "bottom" },
      { id: "right", from: { x: { at: 0, plus: { width: 1 } }, y: 0 }, allowance: 0, opening: "right" },
      { id: "top", from: { x: { at: 0, plus: { width: 1 } }, y: 0.1 }, allowance: 0, opening: "top" },
      { id: "left", from: { x: 0, y: 0.1 }, allowance: 0, opening: "left" },
    ],
  };
  const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "solved",
    density: 0.2,
    parts: [{
      pieces: [piece],
      unknowns: [AutoMovieArchetypeGarmentMeasure.unknown({ id: "width", from: 0.2, below: 1 })],
      solve: [AutoMovieArchetypeGarmentMeasure.fitting({
        unknowns: ["width"],
        lengths: [{ runs: [{ piece: "strip", run: "bottom" }], equals: 0.35 }],
      })],
      limits: [AutoMovieArchetypeGarmentMeasure.limit({
        path: "width",
        value: { at: 0, plus: { width: 1 } },
        above: 0,
        below: 1,
        reason: "a strip has a positive admitted width",
      })],
    }],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.ok(nclose(cut.value.solution.width!, 0.35, 1e-9));
  assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.035, 1e-9));
});

it("reports authored limits in order while keeping the independent cut", () => {
  const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "limited",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      limits: [
        AutoMovieArchetypeGarmentMeasure.limit({ path: "low", value: -1, above: 0, reason: "low stays positive" }),
        AutoMovieArchetypeGarmentMeasure.limit({ path: "high", value: 3, maximum: 2, reason: "high stays at most two" }),
      ],
    }],
  }));
  assert.ok(!cut.success);
  assert.deepEqual(
    cut.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    [["range", ["high"], 3], ["range", ["low"], -1]],
  );
  assert.ok(nclose(cut.value!.outlines[0]!.grossArea, 0.04, 1e-12));
});

it("draws a panel from constructed points, a Bezier curve and its arc-length midpoint", () => {
  const curve = AutoMovieArchetypeGarmentMeasure.curve(
    AutoMovieArchetypeGarmentMeasure.point(0, 0),
    AutoMovieArchetypeGarmentMeasure.point(0.2, 0.1),
    AutoMovieArchetypeGarmentMeasure.point(0.4, 0),
  );
  const board: IAutoMovieGarmentDeclaration.IPiece = {
    id: "board",
    grain: { x: 1, y: 0 },
    points: [
      AutoMovieArchetypeGarmentMeasure.construction({ type: "point", id: "topLeft", x: 0.4, y: 0.2 }),
      AutoMovieArchetypeGarmentMeasure.construction({ type: "along", id: "mid", curve, fraction: 0.5 }),
    ],
    placement: { pivot: "mid", translation: { x: 0, y: 0, z: 0 } },
    runs: [
      { id: "bottom", from: AutoMovieArchetypeGarmentMeasure.point(0, 0), allowance: 0, opening: "bottom" },
      { id: "right", from: AutoMovieArchetypeGarmentMeasure.point(0.4, 0), allowance: 0, opening: "right" },
      { id: "top", from: "topLeft", allowance: 0, opening: "top" },
      { id: "left", from: AutoMovieArchetypeGarmentMeasure.point(0, 0.2), allowance: 0, opening: "left" },
    ],
  };
  const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "chart",
    density: 0.2,
    parts: [{ pieces: [board] }],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.08, 1e-12));
  const pivot = cut.value.placements.board!.pivot;
  assert.ok(nclose(pivot.x, 0.2, 1e-12) && nclose(pivot.y, 0.05, 1e-12));
});

it("measures wearer section quarters and height through a surface dressing", () => {
  const points = [[0.11, 0], [0, -0.08], [-0.09, 0], [0, 0.13]] as const;
  const positions = [0, 2].flatMap((y) => points.flatMap(([x, z]) => [x, y, z]));
  const indices = points.flatMap((_, i) => {
    const j = (i + 1) % points.length;
    return [i, j, j + points.length, i, j + points.length, i + points.length];
  });
  const surface = AutoMovieArchetypeDressing.surface({
    positions,
    indices,
    joints: {},
    sections: { waist: { x: 0, y: 1, z: 0 } },
  });
  const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: surface, layers: [] });
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "measured",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [
        AutoMovieArchetypeGarmentMeasure.figure("waistTotal", AutoMovieArchetypeGarmentMeasure.section("waist")),
        AutoMovieArchetypeGarmentMeasure.figure("frontLeft", AutoMovieArchetypeGarmentMeasure.quarter("waist", "frontLeft")),
        AutoMovieArchetypeGarmentMeasure.figure("frontRight", AutoMovieArchetypeGarmentMeasure.quarter("waist", "frontRight")),
        AutoMovieArchetypeGarmentMeasure.figure("backLeft", AutoMovieArchetypeGarmentMeasure.quarter("waist", "backLeft")),
        AutoMovieArchetypeGarmentMeasure.figure("backRight", AutoMovieArchetypeGarmentMeasure.quarter("waist", "backRight")),
        AutoMovieArchetypeGarmentMeasure.figure("waistHeight", AutoMovieArchetypeGarmentMeasure.sectionHeight("waist")),
      ],
    }],
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    assert.ok(compiler.add(dressing).success);
    const section = compiler.product(
      { target: "dressing", id: "stand" },
      { type: "section", name: "waist" },
    );
    assert.ok(section.success, section.success ? "" : JSON.stringify(section.errors));
    const cut = compiler.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const arcs = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;
    let total = 0;
    for (const arc of arcs) {
      assert.ok(nclose(cut.value.solution[arc]!, section.value[arc], 1e-12), arc);
      total += section.value[arc];
    }
    assert.ok(nclose(cut.value.solution.waistTotal!, total, 1e-12));
    assert.ok(nclose(cut.value.solution.waistHeight!, 1, 1e-12));
  } finally {
    compiler.close();
  }
});

function landmarkSurface(): IAutoMovieDressingSurface {
  return AutoMovieArchetypeDressing.surface({
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
    joints: {
      leftHand: { x: 0, y: 0, z: 0.5 },
      rightHand: { x: 1, y: 1, z: 0.5 },
    },
  });
}

it("reads symbolic wearer landmarks from a stated surface frame", () => {
  const surface = landmarkSurface();
  const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: surface, layers: [] });
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "landmarks",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [
        AutoMovieArchetypeGarmentMeasure.figure("jointX", AutoMovieArchetypeGarmentMeasure.wearerJoint("leftHand", "x")),
        AutoMovieArchetypeGarmentMeasure.figure("jointY", AutoMovieArchetypeGarmentMeasure.wearerJoint("rightHand", "y")),
        AutoMovieArchetypeGarmentMeasure.figure("jointZ", AutoMovieArchetypeGarmentMeasure.wearerJoint("leftHand", "z")),
        AutoMovieArchetypeGarmentMeasure.figure("span", AutoMovieArchetypeGarmentMeasure.wearerDistance("leftHand", "rightHand")),
        AutoMovieArchetypeGarmentMeasure.figure("slope", AutoMovieArchetypeGarmentMeasure.wearerAngle("leftHand", "rightHand", "x", "y")),
        AutoMovieArchetypeGarmentMeasure.figure(
          "wrapped",
          AutoMovieArchetypeGarmentMeasure.formula(AutoMovieArchetypeGarmentMeasure.landmark(AutoMovieArchetypeGarmentMeasure.wearerJoint("rightHand", "x"))),
        ),
      ],
    }],
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    assert.ok(compiler.add(dressing).success);
    const cut = compiler.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const values = cut.value.solution;
    assert.ok(nclose(values.jointX!, 0, 1e-12));
    assert.ok(nclose(values.jointY!, 1, 1e-12));
    assert.ok(nclose(values.jointZ!, 0.5, 1e-12));
    assert.ok(nclose(values.span!, Math.SQRT2, 1e-12));
    assert.ok(nclose(values.slope!, 45, 1e-12));
    assert.ok(nclose(values.wrapped!, 1, 1e-12));
  } finally {
    compiler.close();
  }
});

it("reports missing wearer landmarks in figure and operand order", () => {
  const surface = landmarkSurface();
  const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: surface, layers: [] });
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "missing",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [
        AutoMovieArchetypeGarmentMeasure.figure("joint", AutoMovieArchetypeGarmentMeasure.wearerJoint("ghost", "x")),
        AutoMovieArchetypeGarmentMeasure.figure("distance", AutoMovieArchetypeGarmentMeasure.wearerDistance("leftHand", "ghost")),
        AutoMovieArchetypeGarmentMeasure.figure("both", AutoMovieArchetypeGarmentMeasure.wearerDistance("ghost", "phantom")),
        AutoMovieArchetypeGarmentMeasure.figure("angle", AutoMovieArchetypeGarmentMeasure.wearerAngle("leftHand", "ghost", "x", "y")),
        AutoMovieArchetypeGarmentMeasure.figure(
          "nested",
          AutoMovieArchetypeGarmentMeasure.sum([AutoMovieArchetypeGarmentMeasure.wearerJoint("ghost", "y"), 1]),
        ),
      ],
    }],
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    assert.ok(compiler.add(dressing).success);
    const cut = compiler.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(!cut.success);
    assert.deepEqual(
      cut.errors.map(({ kind, segments, value }) => [kind, segments, value]),
      [
        ["reference", ["figures", 0, "value", "joint"], "ghost"],
        ["reference", ["figures", 1, "value", "to"], "ghost"],
        ["reference", ["figures", 2, "value", "from"], "ghost"],
        ["reference", ["figures", 2, "value", "to"], "phantom"],
        ["reference", ["figures", 3, "value", "to"], "ghost"],
        ["reference", ["figures", 4, "value", "values", 0, "joint"], "ghost"],
      ],
    );
  } finally {
    compiler.close();
  }
});

it("reports invalid wearer angle projections at their formulas without dropping sibling figures", () => {
  const surface = landmarkSurface();
  const dressing = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: surface, layers: [] });
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "invalidProjection",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [
        AutoMovieArchetypeGarmentMeasure.figure("equal", AutoMovieArchetypeGarmentMeasure.wearerAngle("leftHand", "rightHand", "x", "x")),
        AutoMovieArchetypeGarmentMeasure.figure("flat", AutoMovieArchetypeGarmentMeasure.wearerAngle("leftHand", "rightHand", "x", "z")),
        AutoMovieArchetypeGarmentMeasure.figure("fine", AutoMovieArchetypeGarmentMeasure.wearerJoint("rightHand", "x")),
      ],
    }],
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    assert.ok(compiler.add(dressing).success);
    const cut = compiler.product(garment, {
      type: "cut",
      dressing: { target: "dressing", id: "stand" },
    });
    assert.ok(!cut.success);
    assert.deepEqual(
      cut.errors.map(({ kind, segments, value }) => [kind, segments, value]),
      [
        ["range", ["figures", 0, "value"], {
          type: "wearerAngle",
          from: "leftHand",
          to: "rightHand",
          rise: "x",
          run: "x",
        }],
      ],
    );
    assert.ok(nclose(cut.value!.solution.fine!, 1, 1e-12));
  } finally {
    compiler.close();
  }
});
