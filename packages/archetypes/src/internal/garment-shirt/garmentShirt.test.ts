import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";

function even(value: number): Shirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}
const left: Shirt.ISide = {
  shoulder: 0.2, arm: 0.28, ease: 0.06,
  length: 0.61, cuff: 0.24, passage: 0.22,
};
const size: Shirt.IParams = {
  left, hemHeight: 0.85, torso: 0.65, depth: 0.21, scoop: 0.04,
  chest: even(0.24), chestEase: even(0.02), hip: even(0.24), hipEase: even(0.02),
  frontDrop: 0.08, backDrop: 0.03, halfNeck: 0.09, placket: 0.025,
  band: 0.035, segments: 8, stations: [0.06, 0.25, 0.5], density: 0.16, levels: [],
  allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
};
/** A waist narrower than both the chest and the hip. */
const waist: Shirt.ILevel = {
  drop: 0.2,
  arcs: { frontLeft: 0.225, frontRight: 0.23, backLeft: 0.215, backRight: 0.22 },
  ease: even(0.02),
};
/** Fuller front chest, fuller back hip and unequal sides, as one body might measure. */
const uneven: Shirt.IParams = {
  ...size,
  chest: { frontLeft: 0.25, frontRight: 0.245, backLeft: 0.23, backRight: 0.235 },
  hip: { frontLeft: 0.23, frontRight: 0.235, backLeft: 0.255, backRight: 0.25 },
  hipEase: { frontLeft: 0.025, frontRight: 0.02, backLeft: 0.02, backRight: 0.02 },
  levels: [waist],
};

function run(points: readonly IAutoMovieVector2[]): number {
  let total: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return total;
}
const spread: Shirt.IPose = {
  left: { upper: { x: 1, y: 0, z: 0 }, lower: { x: 1, y: 0, z: 0 }, elbow: 0.3 },
  right: { upper: { x: -1, y: 0, z: 0 }, lower: { x: -1, y: 0, z: 0 }, elbow: 0.3 },
};

function prepare(params: Shirt.IParams): Shirt.IPrepared {
  const result = Shirt.prepare(params, spread);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function torso(shirt: Shirt.IDraft): readonly IAutoMovieGarmentPanel[] {
  return shirt.pattern.panels.filter((panel) => !panel.id.endsWith(".sleeve") && !panel.id.endsWith(".cuff"));
}

function travel(flat: readonly IAutoMovieVector2[], run: readonly number[]): number {
  let total: number = 0;
  for (let i: number = 1; i < run.length; ++i) {
    const a: IAutoMovieVector2 = flat[run[i - 1]!]!;
    const b: IAutoMovieVector2 = flat[run[i]!]!;
    total += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return total;
}

// A picometre covers roundoff from summing the sampled metre-scale chords.
const roundoff: number = 1e-12;

describe("garmentShirt", () => {
  for (const scale of [1, 1.15])
    it(`preserves the torso at scale ${scale} through sleeve edits and articulated poses`, () => {
      const side: Shirt.ISide = { ...left, shoulder: left.shoulder * scale };
      const body: Shirt.IParams = { ...size, chest: even(0.24 * scale), hip: even(0.24 * scale) };
      const long: Shirt.IPrepared = prepare({ ...body, left: side });
      const short: Shirt.IPrepared = prepare({
        ...body, left: { ...side, length: 0.255, cuff: 0.32, passage: 0.29 },
      });
      assert.deepEqual(torso(short), torso(long));
      for (const shirt of [short, long]) {
        const { topology: mesh, positions } = shirt;
        const seams = mesh.seams.filter((s) => s.id.endsWith(".armhole"));
        assert.equal(seams.length, 4);
        for (const seam of seams) {
          assert.ok(nclose(travel(mesh.flat, seam.a), travel(mesh.flat, seam.b), roundoff));
          assert.ok(travel(mesh.flat, seam.a) > size.depth);
          assert.deepEqual(seam.a.map((i) => mesh.particles[i]), seam.b.map((i) => mesh.particles[i]));
          const shoulder: number = Math.max(...seam.a.map((i) => Math.abs(positions[3 * mesh.particles[i]!]!)));
          assert.ok(nclose(shoulder, side.shoulder, roundoff));
        }
        const rim = mesh.rims.find((r) => r.names.includes("left.cuff"))!;
        const length: number = shirt === long ? 0.61 : 0.255;
        const radius: number = (shirt === long ? 0.24 : 0.32) / (2 * Math.PI);
        const y: number = 1.5 - 0.34 / (2 * Math.PI);
        const lifted = shirt.pose({ ...spread, left: {
          ...spread.left, upper: { x: 0, y: 1, z: 0 }, lower: { x: 0, y: 1, z: 0 },
        } });
        const crossed = shirt.pose({
          left: { ...spread.left, upper: { x: 0, y: 0, z: 1 }, lower: spread.right.lower },
          right: { ...spread.right, upper: { x: 0, y: 0, z: 1 }, lower: spread.left.lower },
        });
        assert.ok(lifted.success && crossed.success);
        for (const i of rim.particles) {
          const k: number = 3 * i;
          assert.ok(nclose(positions[k]!, side.shoulder + length, roundoff));
          assert.ok(nclose(lifted.value[k + 1]!, y + length, roundoff));
          assert.ok(nclose(Math.hypot(lifted.value[k]! - side.shoulder, lifted.value[k + 2]!), radius, roundoff));
          if (shirt === long) {
            assert.ok(nclose(crossed.value[k]!, side.shoulder - 0.31, roundoff));
            assert.ok(nclose(Math.hypot(crossed.value[k + 1]! - y, crossed.value[k + 2]! - 0.3), radius, roundoff));
          }
        }
        // The closest point on each regular cuff chord is its midpoint.
        // Check the inscribed aperture, including the space between vertices.
        const passingRadius: number = (shirt === long ? 0.22 : 0.29) / (2 * Math.PI);
        for (const [index, particle] of rim.particles.entries()) {
          const a: number = 3 * particle;
          const b: number = 3 * rim.particles[(index + 1) % rim.particles.length]!;
          const raised: Float64Array = lifted.value;
          assert.ok(Math.hypot(
            (raised[a]! + raised[b]!) / 2 - side.shoulder,
            (raised[a + 2]! + raised[b + 2]!) / 2,
          ) > passingRadius);
          if (shirt === long)
            assert.ok(Math.hypot(
              (crossed.value[a + 1]! + crossed.value[b + 1]!) / 2 - y,
              (crossed.value[a + 2]! + crossed.value[b + 2]!) / 2 - 0.3,
            ) > passingRadius);
        }
        for (const seam of seams)
          for (const draw of seam.a) {
            const k: number = 3 * mesh.particles[draw]!;
            for (let j: number = k; j < k + 3; ++j)
              assert.ok(nclose(crossed.value[j]!, positions[j]!, roundoff));
          }
        assert.equal(mesh.rims.length, 3);
        const opening = mesh.rims.find((r) => r.names.includes("neck"))!;
        assert.ok(["hem", "left.placket", "right.placket"].every((name) => opening.names.includes(name)));
        for (const closure of shirt.closures)
          for (const site of [closure.left, closure.right])
            assert.ok(mesh.flat.some((point, i) => mesh.panels[i] === site.panel &&
              nclose(point.x, site.point.x, roundoff) && nclose(point.y, site.point.y, roundoff)));
      }
    });

  it("drafts each quarter from its own arcs and keeps every seam pair equal", () => {
    for (const params of [size, uneven]) {
      const drafted = Shirt.draft(params);
      if (!drafted.success) assert.fail(JSON.stringify(drafted.errors));
      const { pattern } = drafted.value;
      const find = (panel: string, id: string): readonly IAutoMovieVector2[] =>
        pattern.panels.find((p) => p.id === panel)!.edges.find((e) => e.id === id)!.points;
      for (const side of ["left", "right"] as const) {
        const quarter = (face: "front" | "back") =>
          `${face}${side === "left" ? "Left" : "Right"}` as keyof Shirt.IQuarters;
        for (const face of ["front", "back"] as const) {
          // The pit stays on the chest quadrant boundary.
          const pit: IAutoMovieVector2 = find(`${side}.${face}`, "side").find((p) => p.y === params.torso - params.depth)!;
          const q = quarter(face);
          assert.ok(nclose(Math.abs(pit.x), params.chest[q] + params.chestEase[q], 1e-15));
        }
        // Moving the side seam at the hem keeps this side's hem.
        const hem: number = run(find(`${side}.front`, "hem")) + run(find(`${side}.back`, "hem")) + params.placket;
        assert.ok(nclose(hem, params.hip[quarter("front")] + params.hipEase[quarter("front")] +
          params.hip[quarter("back")] + params.hipEase[quarter("back")], 1e-12));
        for (const level of params.levels) {
          // Each level keeps its finished arcs on this side, and both side
          // seams reach it after the same run from the hem.
          const y: number = params.torso - params.depth - level.drop;
          const at = (face: "front" | "back"): number =>
            Math.abs(find(`${side}.${face}`, "side").find((p) => p.y === y)!.x);
          const below = (face: "front" | "back"): number =>
            run(find(`${side}.${face}`, "side").filter((p) => p.y <= y));
          const [f, b] = [quarter("front"), quarter("back")];
          assert.ok(nclose(at("front") + at("back"), level.arcs[f] + level.ease[f] + level.arcs[b] + level.ease[b], 1e-12));
          assert.ok(nclose(below("front"), below("back"), 1e-12));
        }
        for (const [panel, id] of [["", "side"], [".sleeve", "inner"], [".sleeve", "outer"], [".cuff", "inner"]] as const)
          assert.ok(nclose(run(find(`${side}.front${panel}`, id)), run(find(`${side}.back${panel}`, id)), 1e-12), panel + id);
        for (const face of ["front", "back"] as const)
          assert.ok(nclose(run(find(`${side}.${face}`, "armhole")), run(find(`${side}.${face}.sleeve`, "cap")), 1e-12));
        // The two sleeve halves add up to the biceps with its ease, and the cuff halves to the cuff.
        const s: Shirt.ISide = params[side] ?? params.left;
        const widest = (panel: string, id: string): number => Math.max(...find(panel, id).map((p) => Math.abs(p.x)));
        assert.ok(nclose(widest(`${side}.front.sleeve`, "inner") + widest(`${side}.back.sleeve`, "inner"), s.arm + s.ease, 1e-12));
        assert.ok(nclose(run(find(`${side}.front.cuff`, "rim")) + run(find(`${side}.back.cuff`, "rim")), s.cuff, 1e-12));
      }
      const laid = AutoMovieArchetypePattern.validate(pattern);
      assert.ok(laid.success);
      for (const piece of laid.value.cuts) assert.ok(piece.cutArea > piece.grossArea, piece.id);
      // The level vertices sew to the same stations on both faces.
      prepare(params);
    }
  });

  it("grades one side independently and rejects a swapped cap by its balance marks", () => {
    const shirt: Shirt.IPrepared = prepare({
      ...size, right: { ...left, shoulder: 0.22, ease: 0.08 },
      chest: { ...size.chest, frontRight: 0.27, backRight: 0.27 },
      hip: { ...size.hip, frontRight: 0.27, backRight: 0.27 },
    });
    const { flat, panels } = shirt.topology;
    const right: number = Math.max(...flat.map((v, i) => panels[i] === "right.front" ? Math.abs(v.x) : 0));
    assert.ok(nclose(right, 0.29, roundoff));
    const seams: IAutoMovieGarmentSeam[] = shirt.seams.map((s) => {
      if (s.id !== "left.front.armhole" && s.id !== "left.back.armhole") return s;
      const other = shirt.seams.find((t) => t.id === (s.id === "left.front.armhole" ? "left.back.armhole" : "left.front.armhole"))!;
      return { ...s, b: other.b };
    });
    const reversed = AutoMovieCoreGarmentSeams.compile(shirt.pattern, seams);
    assert.ok(!reversed.success && reversed.errors.some((e) => e.reason.includes("notch")));
  });

  it("refuses impossible cuff passage, cap reach and misplaced closures", () => {
    const disordered = Shirt.draft({ ...size, stations: [0.2, 0.1] });
    assert.ok(!disordered.success);
    assert.deepEqual(disordered.errors.map((e) => e.path), ["stations[1]"]);
    for (const [levels, path] of [
      [[{ ...waist, drop: size.torso - size.depth }], "levels[0].drop"],
      [[waist, waist], "levels[1].drop"],
      [[{ ...waist, ease: { ...waist.ease, backLeft: -0.3 } }], "levels[0].ease.backLeft"],
    ] as const) {
      const refused = Shirt.draft({ ...size, levels });
      assert.ok(!refused.success);
      assert.deepEqual(refused.errors.map((e) => e.path), [path]);
    }
    const bad = Shirt.draft({ ...size, left: { ...left, cuff: 0.2 } });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((e) => e.path), ["left.cuff", "right.cuff"]);
    assert.ok(!Shirt.draft({ ...size, left: { ...left, length: 0.12 } }).success);
    assert.ok(!Shirt.draft({ ...size, left: { ...left, ease: 0.25 } }).success);
    // Four chords around a 240 mm cuff do not admit a 220 mm circular hand.
    assert.ok(!Shirt.draft({ ...size, segments: 2 }).success);
    const shirt: Shirt.IPrepared = prepare(size);
    assert.ok(!shirt.pose({ ...spread, left: { ...spread.left, upper: { x: 0, y: 0, z: 0 } } }).success);
  });
});
