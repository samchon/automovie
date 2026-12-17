import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "./cutGarment";

type Declaration = IAutoMovieGarmentDeclaration;

/** A tube of two panels 0.3 wide and 0.4 high, the back mirrored. */
const tube: Declaration = {
  name: "tube",
  density: 0.2,
  pieces: (["front", "back"] as const).map((id): Declaration.IPiece => ({
    id,
    grain: { x: 0, y: 1 },
    mirror: id === "back",
    placement: {
      pivot: { x: 0.1, y: 0.4 },
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "hem", from: { x: 0, y: 0 }, segments: 6, allowance: 0.02, opening: "hem" },
      {
        id: "right",
        from: { x: 0.3, y: 0 },
        allowance: 0.01,
        notches: [{ id: `${id}.hip`, at: 0.25 }],
      },
      { id: "waist", from: { x: 0.3, y: 0.4 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: 0, y: 0.4 }, allowance: 0.01 },
    ],
  })),
  seams: [],
};

const sewn: Declaration = {
  ...tube,
  pieces: tube.pieces.map((piece) => ({
    ...piece,
    runs: piece.runs.map((run) => ({ ...run, notches: [] })),
  })),
  seams: ["left", "right"].map((edge) => ({
    id: edge,
    a: [{ panel: "front", edge, from: 0, to: 1 }],
    b: [{ panel: "back", edge, from: 1, to: 0 }],
  })),
};

function cut(declaration: Declaration): IAutoMovieGarmentCut {
  const result = cutGarment(declaration);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function refuse(declaration: Declaration, axis: string): void {
  const result = cutGarment(declaration);
  assert.ok(!result.success);
  assert.deepEqual([...new Set(result.errors.map((one) => one.axis))], [axis]);
}

function measure(points: readonly IAutoMovieVector2[]): number {
  return points.slice(1).reduce((sum, p, i) =>
    sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0);
}

describe("cutGarment", () => {
  it("cuts a rectangle with its own allowance on each side", () => {
    const { outlines, topology } = cut({ ...tube, density: null });
    assert.equal(topology, null);
    for (const { grossArea, cutArea } of outlines) {
      assert.ok(nclose(grossArea, 0.12, 1e-15));
      // 0.3 and both seams, by 0.4 and the hem.
      assert.ok(nclose(cutArea, 0.32 * 0.42, 1e-15));
    }
  });

  it("mirrors a piece with its marks and the point it hangs from", () => {
    const { pattern, placements } = cut({ ...tube, density: null });
    const [front, back] = pattern.panels;
    assert.deepEqual(back!.edges.map(({ id }) => id), ["left", "waist", "right", "hem"]);
    assert.deepEqual(back!.edges[2]!.points, [{ x: -0.3, y: 0.4 }, { x: -0.3, y: 0 }]);
    assert.deepEqual(front!.edges[1]!.notches, [{ id: "front.hip", at: 0.25 }]);
    assert.deepEqual(back!.edges[2]!.notches, [{ id: "back.hip", at: 0.75 }]);
    assert.deepEqual(placements.back!.pivot, { x: -0.1, y: 0.4 });
    assert.deepEqual(placements.back!.turn, { y: 180, z: 0 });
  });

  it("sews a mirrored pair and weighs all its cloth", () => {
    const { topology } = cut({ ...sewn, passages: [{ opening: "hem", girth: 0.57 }] });
    assert.ok(nclose(topology!.masses.reduce((a, b) => a + b), 0.048, 1e-15));
    assert.deepEqual(topology!.rims.map(({ names }) => names[0]).sort(), ["hem", "waist"]);
    // Twelve sides of 0.05 m stand at cos(pi / 12) of the radius.
    refuse({ ...sewn, passages: [{ opening: "hem", girth: 0.58 }] }, "passages[hem]");
  });

  it("solves a curve for the length of its run", () => {
    const declaration = (equals: number): Declaration => ({
      name: "fork",
      density: null,
      seams: [],
      unknowns: [{ id: "reach", below: equals }],
      lengths: [{ piece: "quarter", runs: ["rise", "curve"], equals }],
      pieces: [{
        id: "quarter",
        grain: { x: 0, y: 1 },
        runs: [
          { id: "rise", from: { x: 0, y: 0.3 }, allowance: 0 },
          {
            id: "curve",
            from: { x: 0, y: 0.15 },
            bend: { x: 0, y: 0 },
            segments: 12,
            allowance: 0,
          },
          { id: "leg", from: { x: { at: 0, plus: { reach: -1 } }, y: 0 }, allowance: 0 },
          { id: "side", from: { x: 0.2, y: 0 }, allowance: 0 },
          { id: "top", from: { x: 0.2, y: 0.3 }, allowance: 0 },
        ],
      }],
    });
    let reach: number = 0;
    for (const equals of [0.33, 0.35, 0.4]) {
      const { pattern, solution } = cut(declaration(equals));
      const [rise, curve] = pattern.panels[0]!.edges;
      assert.ok(nclose(measure(rise!.points) + measure(curve!.points), equals, 1e-14));
      assert.equal(curve!.points.at(-1)!.x, -solution.reach!);
      assert.ok(solution.reach! > reach);
      reach = solution.reach!;
    }
    // The rise and the drop alone are longer.
    refuse(declaration(0.25), "lengths[quarter]");
  });

  it("bends a run by two control points", () => {
    // Controls one third of the way up from each end hold the middle at 3/4 of them.
    const { pattern } = cut({
      ...tube,
      density: null,
      pieces: [{
        ...tube.pieces[0]!,
        runs: tube.pieces[0]!.runs.map((run) => run.id === "waist"
          ? { ...run, bend: [{ x: 0.2, y: 0.36 }, { x: 0.1, y: 0.36 }], segments: 4 }
          : run),
      }],
    });
    const waist = pattern.panels[0]!.edges[2]!.points;
    for (const [i, x] of [0.3, 0.225, 0.15, 0.075, 0].entries())
      assert.ok(nclose(waist[i]!.x, x, 1e-15));
    assert.ok(nclose(waist[2]!.y, 0.37, 1e-15));
    // Within the cubic's end tangents, both quarters stand at 9/16 of the controls.
    assert.ok(nclose(waist[1]!.y, 0.3775, 1e-15) && nclose(waist[3]!.y, 0.3775, 1e-15));
  });

  it("lays an armhole reflected into a cap of the same steps", () => {
    const declaration = (width: number, within: boolean): Declaration => ({
      name: "sleeve",
      density: null,
      seams: [],
      unknowns: [{ id: "rise", below: 0.5 }],
      pieces: [
        {
          id: "body",
          grain: { x: 0, y: 1 },
          runs: [
            { id: "bottom", from: { x: 0, y: 0 }, allowance: 0 },
            {
              id: "armhole",
              from: { x: 0.25, y: 0 },
              bend: { x: 0.18, y: 0.1 },
              segments: 8,
              allowance: 0,
            },
            { id: "top", from: { x: 0.2, y: 0.2 }, allowance: 0 },
            { id: "centre", from: { x: 0, y: 0.2 }, allowance: 0 },
          ],
        },
        {
          id: "sleeve",
          grain: { x: 0, y: 1 },
          runs: [
            { id: "band", from: { x: 0, y: 0 }, allowance: 0 },
            { id: "inner", from: { x: 0.1, y: 0 }, allowance: 0 },
            {
              id: "cap",
              from: { x: width, y: { at: 0.6, plus: { rise: -1 } } },
              like: { piece: "body", run: "armhole", within },
              allowance: 0,
            },
            { id: "outer", from: { x: 0, y: 0.6 }, allowance: 0 },
          ],
        },
      ],
    });
    const { pattern, solution } = cut(declaration(0.15, true));
    // The armhole's chord is the hypotenuse over the sleeve's width.
    assert.ok(nclose(solution.rise!, Math.sqrt(0.05 ** 2 + 0.2 ** 2 - 0.15 ** 2), 1e-14));
    const armhole = pattern.panels[0]!.edges[1]!.points;
    const cap = pattern.panels[1]!.edges[2]!.points;
    for (let i: number = 1; i < armhole.length; ++i)
      assert.ok(nclose(measure(armhole.slice(i - 1, i + 1)), measure(cap.slice(i - 1, i + 1)), 1e-14));
    // Both scoops lie on the cloth's side of their chords.
    const side = (p: readonly IAutoMovieVector2[]): number => {
      const [a, b, c] = [p[0]!, p[4]!, p.at(-1)!];
      return (c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x);
    };
    assert.ok(side(armhole) > 0);
    assert.ok(nclose(side(armhole), -side(cap), 1e-14));
    refuse(declaration(0.25, true), "pieces[sleeve].runs[cap].like");
  });

  it("folds darts of equal legs into the cloth of a level run", () => {
    const declaration = (axis: number, depth: number): Declaration => ({
      ...sewn,
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        darts: [{ run: "waist", axis, intake: 0.04, depth }],
      })),
    });
    const { pattern, topology } = cut(declaration(0.1, 0.12));
    const [front, back] = pattern.panels.map(({ darts }) => darts![0]!);
    assert.ok(nclose(front!.apex.x, 0.1) && nclose(front!.apex.y, 0.28));
    assert.ok(nclose(back!.apex.x, -0.1) && nclose(back!.apex.y, 0.28));
    assert.ok(nclose(front!.to - front!.from, 0.04 / 0.3));
    // The fold keeps its cloth.
    assert.ok(nclose(topology!.masses.reduce((a, b) => a + b), 0.048, 1e-15));
    const misplaced = cutGarment(declaration(0.29, 0.12));
    assert.ok(!misplaced.success);
    assert.deepEqual(misplaced.errors.map(({ axis }) => axis), ["pieces[front].darts", "pieces[back].darts"]);
  });

  it("names every figure outside its range and every absent reference", () => {
    const result = cutGarment({
      ...sewn,
      seams: [],
      passages: [{ opening: "cuff", girth: 0.2 }],
      limits: [
        { path: "length", value: NaN, above: 0, reason: "a measure is positive" },
        { path: "ease", value: 0, minimum: 0, reason: "no tighter than the body" },
        { path: "drop", value: 0.4, above: 0, below: 0.4, reason: "the hip lies above the hem" },
      ],
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis }) => axis), ["passages", "length", "drop"]);
    assert.deepEqual(result.errors[2]!.feasible, {
      kind: "range", minimum: 0, maximum: 0.4, unit: "", open: "both",
    });
  });

  it("refuses a crossing loop, a pinched cut line and a misplaced button", () => {
    const shape = (points: readonly (readonly [number, number])[], allowance: number): Declaration => ({
      name: "shape",
      density: null,
      seams: [],
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        runs: points.map(([x, y], i) => ({ id: `${i}`, from: { x, y }, allowance })),
      }],
    });
    refuse(shape([[0, 0], [1, 1], [1, 0], [0, 1]], 0), "pieces[a].runs");
    const slot = [[0, 0], [1, 0], [1, 1], [0.55, 1], [0.55, 0.5], [0.45, 0.5], [0.45, 1], [0, 1]] as const;
    refuse(shape(slot, 0.06), "pieces[a].runs");
    cut(shape(slot, 0.04));
    const site = (x: number) => ({ panel: "a", point: { x, y: 0 } });
    refuse({
      ...shape([[0, 0], [1, 0], [0, 1]], 0),
      closures: [{ id: "top", left: site(0), right: site(0.5) }],
    }, "closures[top]");
  });
});
