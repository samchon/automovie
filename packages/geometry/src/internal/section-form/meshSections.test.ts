import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieGeometryError,
  IAutoMovieMeshTarget,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import type { ISectionForm } from "./ISectionForm";
import { meshSections } from "./meshSections";
import { prepareLoftForm } from "./prepareLoftForm";

type Outline = IAutoMovieConstructionLoft.IKnot[];

const DEVIATION: number = 1e-4;

/** `u` along X and `v` along Z, which advance along Y. */
const UPRIGHT: IAutoMovieConstructionAxis = {
  type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 0, z: 1 },
};

function loft(
  sections: readonly [station: number, outline: Outline][],
  more: Partial<IAutoMovieConstructionLoft.ILoop> = {},
  axis: IAutoMovieConstructionAxis = UPRIGHT,
): IAutoMovieConstructionLoft {
  return {
    type: "loft", name: "part", axis,
    loops: [{ name: "skin", sections: sections.map(([station, outline]) => ({ station, outline })), ...more }],
  };
}

/** Knots round the origin at the radius given for each. */
function round(count: number, radius: (i: number) => number, corner: boolean): Outline {
  return Array.from({ length: count }, (_, i) => {
    const angle: number = (2 * Math.PI * i) / count;
    return { point: [radius(i) * Math.cos(angle), radius(i) * Math.sin(angle)], ...(corner && { corner }) };
  });
}

function draw(prepared: IAutoMovieResult<ISectionForm, IAutoMovieGeometryError, null>): {
  readonly volume: number;
  readonly points: number[][];
} {
  assert.ok(prepared.success, JSON.stringify(prepared));
  const result = meshSections(prepared.value, DEVIATION);
  assert.ok(result.success, JSON.stringify(result));
  const { positions, indices }: Pick<IAutoMovieMeshTarget, "positions" | "indices"> = result.value;
  const topology = inspectMeshTopology({ positions, indices, normals: null, uvs: null, skin: null });
  assert.ok(topology.watertight && !topology.degenerate && topology.nonManifoldEdges === 0);
  return { volume: topology.volume, points: positions.flatMap((_, i) => i % 3 ? [] : [positions.slice(i, i + 3)]) };
}

describe("meshSections", () => {
  test("Prove crack free local surface refinement across a moving boundary", () => {
    for (const count of [8, 16]) {
      const at = (phase: number) => {
        const radius = 0.1 * (1 + 4 * phase * (1 - phase));
        const outline = round(count, () => radius, true);
        const result = draw(prepareLoftForm(loft([[0, outline], [1, outline]]), DEVIATION));
        assert.equal(result.points.length, 4 * count);
        const area = count * radius * radius * Math.sin(2 * Math.PI / count) / 2;
        assert.ok(Math.abs(result.volume - area) < 1e-12);
        return result;
      };
      const open = at(0);
      const closed = at(1);
      const middle = at(0.5);
      assert.deepEqual(open, closed);
      assert.ok(middle.volume > 3 * Math.max(open.volume, closed.volume));
      assert.deepEqual(at(0), open);
      assert.deepEqual(at(0.5), middle);
    }
  });

  test("draws a beam of three flat sides and a star-shaped stem", () => {
    for (const [outline, area] of [
      [round(3, () => 0.1, true), (3 * Math.sqrt(3) * 0.1 ** 2) / 4],
      [round(10, (i) => (i % 2 === 0 ? 0.1 : 0.05), true), 5 * 0.1 * 0.05 * Math.sin(Math.PI / 5)],
    ] as const) {
      const { volume, points } = draw(prepareLoftForm(loft([[0, outline], [2, outline]]), DEVIATION));
      assert.ok(Math.abs(volume - 2 * area) <= 1e-12, `${volume} for ${2 * area}`);
      // Flat walls need no line between their corners.
      assert.equal(points.length, 4 * outline.length);
    }
  });

  test("closes a five-lobed fruit in a point at both ends", () => {
    const outline: Outline = round(25, (i) => 0.05 * (1 + 0.15 * Math.cos((2 * Math.PI * i) / 5)), false);
    const tip: Outline = [{ point: [0.01, 0] }];
    const { volume, points } = draw(prepareLoftForm(loft([[0, tip], [0.03, outline], [0.07, outline], [0.1, tip]]), DEVIATION));
    assert.ok(volume > 0);
    for (const end of [0, 0.1]) {
      const at = points.filter(([, y]) => Math.abs(y! - end) <= 1e-15);
      assert.equal(at.length, 1);
      assert.ok(Math.abs(at[0]![0]! - 0.01) <= 1e-15);
    }
  });

  test("faces outwards whichever way the outlines run and the plane looks", () => {
    const forward: Outline = round(5, () => 0.1, false);
    const facing: IAutoMovieConstructionAxis = { ...UPRIGHT, u: { x: 0, y: 0, z: 1 }, v: { x: 1, y: 0, z: 0 } };
    const volumes: number[] = [UPRIGHT, facing].flatMap((axis) => [forward, [...forward].reverse()].map((outline) =>
      draw(prepareLoftForm(loft([[0, outline], [1, outline]], {}, axis), DEVIATION)).volume));
    assert.ok(volumes[0]! > 0);
    for (const volume of volumes) assert.ok(Math.abs(volume - volumes[0]!) <= 1e-12);
  });

  test("a bore leaves the ring between two rounds, within the deviation of both", () => {
    const form: IAutoMovieConstructionLoft = loft([[0, round(8, () => 0.1, false)], [1, round(8, () => 0.1, false)]]);
    const bore: IAutoMovieConstructionLoft = loft([[0, round(8, () => 0.06, false)], [1, round(8, () => 0.06, false)]]);
    form.loops.push({ ...bore.loops[0]!, name: "bore", hole: true });
    const { volume } = draw(prepareLoftForm(form, DEVIATION));
    const expected: number = Math.PI * (0.1 ** 2 - 0.06 ** 2);
    // A round of eight smooth knots is a circle to a thousandth of its radius.
    assert.ok(Math.abs(volume - expected) <= 2 * Math.PI * 0.16 * 3 * DEVIATION, `${volume} for ${expected}`);
  });

  test("leads a marked corner through its guide and leaves the opposite one", () => {
    const square: Outline = ([[1, 1, "a"], [-1, 1, "b"], [-1, -1, "c"], [1, -1, "d"]] as const)
      .map(([x, y, mark]) => ({ point: [x * 0.1, y * 0.1], corner: true, mark }));
    const { points } = draw(prepareLoftForm(
      loft([[0, square], [1, square]], { guides: [{ mark: "a", points: [{ station: 0.5, point: [0.15, 0.2] }] }] }), DEVIATION));
    for (const place of [[0.15, 0.5, 0.2], [-0.1, 0.5, -0.1]])
      assert.ok(points.some((point) => point.every((value, k) => Math.abs(value - place[k]!) <= 1e-12)), `${place}`);
  });

  test("a drawn wall keeps between its neighbouring sections and stays level between equal ones", () => {
    const square = (half: number): Outline => ([[1, 1, "a"], [-1, 1, "b"], [-1, -1, "c"], [1, -1, "d"]] as const)
      .map(([x, y, mark]) => ({ point: [x * half, y * half], corner: true, mark }));
    const sections: [station: number, outline: Outline][] = [[0, square(0.1)], [0.1, square(0.2)], [0.9, square(0.2)], [1, square(0.1)]];
    // The second one is led outwards at one corner, halfway between the equal sections.
    for (const guided of [false, true]) {
      const { points } = draw(prepareLoftForm(
        loft(sections, guided ? { guides: [{ mark: "a", points: [{ station: 0.5, point: [0.3, 0.25] }] }] } : {}), DEVIATION));
      for (const [x, y, z] of points as [number, number, number][]) {
        const [least, most] = y < 0.1 || y > 0.9 ? [0.1, 0.2] : [0.2, 0.2];
        // The sides away from the guide, whose corner is the one where both are positive.
        for (const side of guided ? [-x, -z] : [Math.abs(x), Math.abs(z)])
          assert.ok(side <= most + 1e-12, `${side} at ${y}`);
        assert.ok(Math.max(Math.abs(x), Math.abs(z)) >= least - 1e-12 || y === 0 || y === 1, `${x} ${y} ${z}`);
        assert.ok(x <= 0.3 + 1e-12 && z <= 0.25 + 1e-12);
      }
      assert.equal(points.some((point) => [0.3, 0.5, 0.25].every((value, k) => Math.abs(value - point[k]!) <= 1e-12)), guided);
    }
  });

  test("every outline is read once, also where the wall is drawn from it", () => {
    const wide = (size: number): Outline => round(8, () => size, false);
    const prepared = prepareLoftForm(loft([[0, wide(0.1)], [0.4, wide(0.2)], [1, wide(0.1)]]), DEVIATION);
    assert.ok(prepared.success);
    const [read, framed]: [number[], number[]] = [[], []];
    const { walls, round: bent, frame } = prepared.value;
    const drawn = meshSections({
      round: bent,
      walls: walls.map((wall) => ({ ...wall, outline: (at: number) => { read.push(at); return wall.outline(at); } })),
      frame: (at) => { framed.push(at); return frame(at); },
    }, DEVIATION);
    // The rows between the marks are drawn, and none of them is placed again.
    assert.ok(drawn.success && read.length > 5);
    assert.equal(new Set(read).size, read.length);
    assert.deepEqual(framed, read);
    assert.deepEqual(drawn, meshSections(prepared.value, DEVIATION));
  });

  test("tells what a loft lacks and which outlines cross", () => {
    const three: Outline = round(3, () => 1, true);
    const square: Outline = round(4, () => 1, true).map((knot, i) => ({ ...knot, mark: `${i}` }));
    for (const [outlines, reason] of [
      [[three], /at least two sections/],
      [[three, three.slice(0, 2)], /at least three knots/],
      [[square, [...square].reverse()], /the same way round/],
      [[square, three], /the same marks/],
      [[three, [three[0]!, three[0]!, three[1]!, three[2]!]], /neighbouring knots/],
    ] as const) {
      const refused = prepareLoftForm(loft(outlines.map((outline, station) => [station, [...outline]])), DEVIATION);
      assert.ok(!refused.success);
      assert.match(refused.errors[0]!.reason, reason);
      assert.equal(refused.errors[0]!.path, "$input.loops[0]");
    }
    const crossing: IAutoMovieConstructionLoft = loft([[0, three], [1, three]]);
    crossing.loops.push({ ...loft([[0, round(3, (i) => i === 0 ? 2 : 0.2, true)], [1, three]]).loops[0]!, name: "bore", hole: true });
    const prepared = prepareLoftForm(crossing, DEVIATION);
    assert.ok(prepared.success);
    const result = meshSections(prepared.value, DEVIATION);
    assert.ok(!result.success);
    assert.match(result.errors[0]!.reason, /station 0 cross/);
  });
});
