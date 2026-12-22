import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { AutoMovieGeometryLoftAssembly as Assembly } from "./AutoMovieGeometryLoftAssembly";

function ball(centre: AutoMovieVector3Tuple, radius: number, detail: number): Assembly.ISketch {
  const [x, y, z] = centre;
  return {
    detail,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = radius * Math.sin(level);
        return [x + wide * Math.cos(turn), y - radius * Math.cos(level), z + wide * Math.sin(turn)];
      });
    }),
    start: [x, y - radius, z],
    end: [x, y + radius, z],
  };
}

const part = (name: string, sketch: Assembly.ISketch, mirrored: boolean = false): Assembly.IPart =>
  ({ type: "part", name, sketch, mirrored });

/** Edges that do not run once in each direction. */
function open({ indices }: Assembly.IMesh): number {
  const edges: Map<string, number> = new Map();
  for (let k = 0; k < indices.length; k += 3)
    for (let i = 0; i < 3; ++i) {
      const [a, b] = [indices[k + i]!, indices[k + (i + 1) % 3]!];
      const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    }
  return [...edges.values()].filter((count) => count !== 0).length;
}

function volume({ positions: p, indices }: Assembly.IMesh): number {
  let sum: number = 0;
  for (let k = 0; k < indices.length; k += 3) {
    const [a, b, c] = [3 * indices[k]!, 3 * indices[k + 1]!, 3 * indices[k + 2]!];
    sum += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!)
      - p[a + 1]! * (p[b]! * p[c + 2]! - p[b + 2]! * p[c]!)
      + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
  }
  return sum / 6;
}

const sphere = (r: number): number => 4 / 3 * Math.PI * r * r * r;
/** Lens shared by two equal spheres. */
const lens = (r: number, apart: number): number => Math.PI * (4 * r + apart) * (2 * r - apart) ** 2 / 12;

describe("AutoMovieGeometryLoftAssembly", () => {
  it("meshes one closed loft on its curved surface", () => {
    const mesh: Assembly.IMesh = Assembly.mesh(part("ball", ball([1, 2, 3], 10, 1.5)));
    expect(open(mesh)).toBe(0);
    expect(volume(mesh) / sphere(10)).toBeCloseTo(1, 1);
    for (let v = 0; v < mesh.positions.length; v += 3)
      expect(Math.abs(Math.hypot(mesh.positions[v]! - 1, mesh.positions[v + 1]! - 2, mesh.positions[v + 2]! - 3) - 10))
        .toBeLessThan(0.1);
  });

  it("reads the signed distance of a part", () => {
    const read = Assembly.prepareDistance(ball([1, 2, 3], 10, 1.5));
    for (const far of [8, 10, 13]) expect(Math.abs(read([1 + far, 2, 3]) - (far - 10))).toBeLessThan(0.1);
  });

  it("joins a part with its reflection into one closed body", () => {
    const sketch: Assembly.ISketch = ball([6, 0, 0], 10, 1.5);
    const mesh: Assembly.IMesh = Assembly.mesh({
      type: "union", radius: 0, children: [part("left", sketch), part("right", sketch, true)],
    });
    expect(open(mesh)).toBe(0);
    expect(volume(mesh) / (2 * sphere(10) - lens(10, 12))).toBeCloseTo(1, 1);
    mesh.owners.forEach((owner, v) => {
      const x: number = mesh.positions[3 * v]!;
      if (Math.abs(x) > 0.1) expect(mesh.parts[owner]).toBe(x > 0 ? "left" : "right");
    });
  });

  it("meshes a symmetric body as one half and its reflection", () => {
    // The two limbs cross the plane, touch it and stand apart from it.
    for (const at of [3, 5, 5.4]) {
      const limb: Assembly.ISketch = ball([at, 9, 1], 5, 0.8);
      const mesh: Assembly.IMesh = Assembly.mesh({
        type: "union", radius: 0.5, children: [part("trunk", ball([0, 0, 0], 8, 1.2)), part("left", limb), part("right", limb, true)],
      }, true);
      expect(open(mesh)).toBe(0);
      const { positions: p, normals: n, charts: c, owners, parts } = mesh;
      const half: number = p.length / 6;
      for (let v = 0; v < half; ++v) {
        const w: number = v + half;
        expect([p[3 * w], p[3 * w + 1], p[3 * w + 2]]).toEqual([-p[3 * v]!, p[3 * v + 1], p[3 * v + 2]]);
        expect([n[3 * w], n[3 * w + 1], n[3 * w + 2]]).toEqual([-n[3 * v]!, n[3 * v + 1], n[3 * v + 2]]);
        const [one, two] = [parts[owners[v]!]!, parts[owners[w]!]!];
        expect(two).toBe(one === "left" ? "right" : one === "right" ? "left" : one);
        // The trunk's sketches run round from x towards z.
        if (one === "trunk") {
          const turn: number = Math.atan2(p[3 * w + 2]!, p[3 * w]!) / (2 * Math.PI) - c[2 * w + 1]!;
          if (Math.hypot(p[3 * w]!, p[3 * w + 2]!) > 2) expect(Math.abs(turn - Math.round(turn))).toBeLessThan(0.02);
        } else expect([c[2 * w], c[2 * w + 1]]).toEqual([c[2 * v], c[2 * v + 1]]);
      }
      const whole: Assembly.IMesh = Assembly.mesh({
        type: "union", radius: 0.5, children: [part("trunk", ball([0, 0, 0], 8, 1.2)), part("left", limb), part("right", limb, true)],
      });
      expect(volume(mesh) / volume(whole)).toBeCloseTo(1, 2);
    }
  });

  it("cuts a part away with an outward surface in the opening", () => {
    const mesh: Assembly.IMesh = Assembly.mesh({
      type: "difference", radius: 0, children: [part("body", ball([0, 0, 0], 10, 1.5)), part("cut", ball([12, 0, 0], 10, 1.5))],
    });
    expect(open(mesh)).toBe(0);
    expect(volume(mesh) / (sphere(10) - lens(10, 12))).toBeCloseTo(1, 1);
    mesh.owners.forEach((owner, v) => {
      if (mesh.parts[owner] === "cut" && mesh.positions[3 * v]! < 3) expect(mesh.normals[3 * v]!).toBeGreaterThan(0);
    });
  });

  it("rounds a join only within its radius", () => {
    const children: Assembly.INode[] = [part("a", ball([6, 0, 0], 10, 1.5)), part("b", ball([-6, 0, 0], 10, 1.5))];
    const round: Assembly.IMesh = Assembly.mesh({ type: "union", radius: 4, children });
    expect(open(round)).toBe(0);
    expect(volume(round)).toBeGreaterThan(volume(Assembly.mesh({ type: "union", radius: 0, children })));
    for (let v = 0; v < round.positions.length; v += 3) {
      const [x, y, z] = [round.positions[v]!, round.positions[v + 1]!, round.positions[v + 2]!];
      const [near, far] = [Math.hypot(Math.abs(x) - 6, y, z), Math.hypot(Math.abs(x) + 6, y, z)];
      if (far - near > 4.2) expect(Math.abs(near - 10)).toBeLessThan(0.1);
    }
  });

  it("closes a wide blend, which is steeper than a distance", () => {
    const balls: [AutoMovieVector3Tuple, number, number][] = [
      [[-1.5, -0.3, -0.3], 2.4, 1.2], [[-2.3, 0.5, 5.2], 2.9, 0.6], [[5.7, -2.1, -1.3], 6.2, 1.2],
    ];
    expect(open(Assembly.mesh({
      type: "union", radius: 7.9, children: balls.map((of, i) => part(`ball${i}`, ball(...of))),
    }))).toBe(0);
  });

  it("turns a ring of sketches about the points they share", () => {
    // Every sketch is half of a disk, from one pole along the skin to the other and back inside.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 12 }, (_, k) => {
      const turn: number = Math.PI * k / 6;
      return [
        ...Array.from({ length: 13 }, (_, j): AutoMovieVector3Tuple => {
          const wide: number = j % 12 ? 10 * Math.sin(Math.PI * j / 12) : 0;
          return [wide * Math.cos(turn), 10 * Math.cos(Math.PI * j / 12), wide * Math.sin(turn)];
        }),
        [0, -4, 0], [0, 4, 0],
      ];
    });
    const mesh: Assembly.IMesh = Assembly.mesh(part("ball", { rows, corners: [0, 12], detail: 1.5 }));
    expect(open(mesh)).toBe(0);
    expect(volume(mesh) / sphere(10)).toBeCloseTo(1, 1);
    for (let v = 0; v < mesh.positions.length; v += 3) {
      const [p, n]: number[][] = [mesh.positions, mesh.normals].map((of) => [...of.slice(v, v + 3)]);
      expect(Math.abs(Math.hypot(...p!) - 10)).toBeLessThan(0.1);
      expect(p!.reduce((sum, x, a) => sum + x * n![a]!, 0) / 10).toBeGreaterThan(0.99);
    }
  });

  it("does not swell where one part runs on in another", () => {
    const children: Assembly.INode[] = [part("a", ball([0, 0, 0], 10, 1.5)), part("b", ball([0, 0, 0], 10, 1.5))];
    const mesh: Assembly.IMesh = Assembly.mesh({ type: "union", radius: 4, children });
    expect(open(mesh)).toBe(0);
    for (let v = 0; v < mesh.positions.length; v += 3)
      expect(Math.abs(Math.hypot(mesh.positions[v]!, mesh.positions[v + 1]!, mesh.positions[v + 2]!) - 10)).toBeLessThan(0.1);
  });

  it("keeps parts apart that face each other across a gap", () => {
    const children: Assembly.INode[] = [part("a", ball([5.6, 0, 0], 5, 0.5)), part("b", ball([-5.6, 0, 0], 5, 0.5))];
    const mesh: Assembly.IMesh = Assembly.mesh({ type: "union", radius: 3, children });
    expect(open(mesh)).toBe(0);
    for (let v = 0; v < mesh.positions.length; v += 3)
      expect(Math.abs(mesh.positions[v]!)).toBeGreaterThan(0.3);
  });

  it("keeps a sketch round beside sketches with uneven steps", () => {
    // The points of every other sketch crowd to one side of the same circle.
    const levels: number[] = [-12, -8, -4, 0, 4, 8, 12];
    const mesh: Assembly.IMesh = Assembly.mesh(part("post", {
      detail: 0.8, start: [0, -13, 0], end: [0, 13, 0],
      rows: levels.map((y, i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const even: number = Math.PI * j / 8;
        const turn: number = i % 2 ? even : even + 0.7 * Math.sin(even);
        return [10 * Math.cos(turn), y, 10 * Math.sin(turn)];
      })),
    }));
    expect(open(mesh)).toBe(0);
    let seen: number = 0;
    for (let v = 0; v < mesh.positions.length; v += 3) {
      if (Math.abs(Math.abs(mesh.positions[v + 1]!) - 4) > 0.2) continue;
      seen++;
      expect(Math.abs(Math.hypot(mesh.positions[v]!, mesh.positions[v + 2]!) - 10)).toBeLessThan(0.05);
    }
    expect(seen).toBeGreaterThan(40);
  });

  it("turns sharply at the corners of a sketch and only there", () => {
    const square: [number, number][] = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    const mesh: Assembly.IMesh = Assembly.mesh(part("post", {
      detail: 0.8, corners: [0, 2, 4, 6], start: [0, -10, 0], end: [0, 10, 0],
      rows: [-8, -4, 0, 4, 8].map((y) => square.map(([x, z]): AutoMovieVector3Tuple => [5 * x, y, 5 * z])),
    }));
    expect(open(mesh)).toBe(0);
    let far: number = 0;
    for (let v = 0; v < mesh.positions.length; v += 3) {
      if (Math.abs(mesh.positions[v + 1]!) > 4) continue;
      const [x, z] = [Math.abs(mesh.positions[v]!), Math.abs(mesh.positions[v + 2]!)];
      expect(Math.abs(Math.max(x, z) - 5)).toBeLessThan(0.15);
      far = Math.max(far, Math.hypot(x, z));
    }
    expect(far).toBeGreaterThan(6.8);
  });

  it("drops sketches and points that the loft through the others holds", () => {
    // A bent tube of growing width, drawn far denser than its curves need.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [level, turn] = [i / 40, Math.PI * j / 24];
      const wide: number = 12 + 5 * level + 3 * Math.sin(5 * level);
      return [20 * level * level + wide * Math.cos(turn), 80 * level, 0.7 * wide * Math.sin(turn)];
    }));
    const sketch: Assembly.ISketch = { detail: 2, rows, start: [0, -6, 0], end: [20, 86, 0] };
    const kept = Assembly.reduce(sketch, 0.1);
    expect(kept.rows.length).toBeLessThan(16);
    expect(kept.points.length).toBeLessThan(20);
    expect(kept.points.length % 2).toBe(0);
    const mesh: Assembly.IMesh = Assembly.mesh(part("tube", {
      ...sketch, rows: kept.places,
    }));
    for (let v = 0; v < mesh.positions.length; v += 3) {
      const [x, y, z] = [mesh.positions[v]!, mesh.positions[v + 1]!, mesh.positions[v + 2]!];
      if (y < 4 || y > 76) continue;
      const level: number = y / 80;
      const wide: number = 12 + 5 * level + 3 * Math.sin(5 * level);
      expect(Math.abs(Math.hypot(x - 20 * level * level, z / 0.7) - wide)).toBeLessThan(0.35);
    }
  });

  it("drops reflected points in pairs and keeps pinned ones", () => {
    const rows: AutoMovieVector3Tuple[][] = [0, 5, 10, 15, 20].map((y) => Array.from({ length: 40 }, (_, j) =>
      [10 * Math.sin(Math.PI * j / 20), y, 14 * Math.cos(Math.PI * j / 20)]));
    const { points } = Assembly.reduce(
      { detail: 2, rows, start: [0, -4, 0], end: [0, 24, 0] }, 0.1, { mirror: "points", pinned: [7] });
    expect(points.length).toBeLessThan(20);
    expect(points).toContain(7);
    for (const j of points) expect(points).toContain((40 - j) % 40);
  });

  it("spends no sketch on points that slide along the skin", () => {
    // The points swing round a plain tube of radius 40 by up to 2 millimetres.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const turn: number = Math.PI * j / 24 + 0.05 * Math.sin(i);
      return [40 * Math.cos(turn), 5 * i, 40 * Math.sin(turn)];
    }));
    const kept = Assembly.reduce({ detail: 5.6, rows, start: [0, -20, 0], end: [0, 220, 0] }, 0.35);
    expect(kept.rows.length).toBeLessThan(14);
    for (const row of kept.places) for (const [x, , z] of row) expect(Math.abs(Math.hypot(x, z) - 40)).toBeLessThan(0.7);
  });

  it("lets go of waves where the skin has slack and nowhere else", () => {
    // A tube of radius 40 with waves of one millimetre. The upper half has slack for them.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [wide, turn] = [40 + Math.sin(Math.PI * i / 4), Math.PI * j / 24];
      return [wide * Math.cos(turn), 5 * i, wide * Math.sin(turn)];
    }));
    const sketch: Assembly.ISketch = { detail: 5.6, rows, start: [0, -20, 0], end: [0, 220, 0] };
    const slack: number[][] = rows.map((row, i) => row.map(() => (i > 20 ? 3 : 0)));
    const [firm, loose] = [Assembly.reduce(sketch, 0.35), Assembly.reduce(sketch, 0.35, { slack })];
    const count = (kept: typeof firm, upper: boolean): number => kept.rows.filter((r) => r > 20 === upper).length;
    expect(count(loose, true)).toBeLessThan(count(firm, true) / 2);
    expect(count(loose, false)).toBeGreaterThanOrEqual(count(firm, false) - 1);
  });

  it("keeps the widest and narrowest sketches and the ends of their axes", () => {
    // Widest at sketch 11 and narrowest at sketch 33 of an ellipse.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 45 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [wide, turn] = [20 + 6 * Math.sin(Math.PI * i / 22), Math.PI * j / 24];
      return [wide * Math.cos(turn), 3 * i, 0.7 * wide * Math.sin(turn)];
    }));
    const kept = Assembly.reduce(
      { detail: 2, rows, start: [0, -8, 0], end: [0, 140, 0] }, 0.5, { prominence: 2 });
    expect(kept.rows).toEqual(expect.arrayContaining([11, 33]));
    expect(kept.points).toEqual(expect.arrayContaining([0, 12, 24, 36]));
  });

  it("closes sketches without ends into a ring", () => {
    const mesh: Assembly.IMesh = Assembly.mesh(part("ring", {
      detail: 1, rows: Array.from({ length: 16 }, (_, i) => Array.from({ length: 12 }, (__, j): AutoMovieVector3Tuple => {
        const [turn, side] = [Math.PI * i / 8, Math.PI * j / 6];
        const wide: number = 10 + 3 * Math.cos(side);
        return [wide * Math.cos(turn), 3 * Math.sin(side), wide * Math.sin(turn)];
      })),
    }));
    expect(open(mesh)).toBe(0);
    expect(volume(mesh) / (2 * Math.PI ** 2 * 10 * 9)).toBeCloseTo(1, 1);
    for (let v = 0; v < mesh.positions.length; v += 3) {
      const [x, y, z] = [mesh.positions[v]!, mesh.positions[v + 1]!, mesh.positions[v + 2]!];
      expect(Math.abs(Math.hypot(Math.hypot(x, z) - 10, y) - 3)).toBeLessThan(0.1);
    }
  });

  it("gives sheets that pass through one cell a vertex each", () => {
    // The walls and gaps between the balls are thinner than the finest cells.
    for (const type of ["union", "difference"] as const)
      for (const apart of [9.6, 9.9, 10, 10.1, 10.4]) {
        const children: Assembly.INode[] = [
          part("a", ball([0, 0, 0], 10, 2)),
          part("b", ball(type === "union" ? [apart, 6, 17] : [apart - 9.7, 0.2, 0.1], type === "union" ? 10 : 9.8, 2)),
        ];
        const mesh: Assembly.IMesh = Assembly.mesh({ type, radius: 0, children });
        expect(open(mesh)).toBe(0);
        const count: Map<string, number> = new Map();
        const next: Map<number, number>[] = Array.from({ length: mesh.positions.length / 3 }, () => new Map());
        for (let k = 0; k < mesh.indices.length; ++k) {
          const base: number = k - k % 3;
          const [a, b, c] = [0, 1, 2].map((i) => mesh.indices[base + (k + i) % 3]!) as [number, number, number];
          const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
          count.set(key, (count.get(key) ?? 0) + 1);
          next[a]!.set(b, c);
        }
        expect(new Set(count.values())).toEqual(new Set([2]));
        // The faces around every vertex form one ring.
        for (const ring of next) {
          const [first] = ring.keys();
          const seen: Set<number> = new Set();
          for (let at = first!; !seen.has(at); at = ring.get(at)!) seen.add(at);
          expect(seen.size).toBe(ring.size);
        }
      }
  });

  it("closes the seam between coarse and fine parts", () => {
    const mesh: Assembly.IMesh = Assembly.mesh({
      type: "union", radius: 1, children: [part("coarse", ball([0, 0, 0], 20, 6)), part("fine", ball([19, 3, 1], 4, 0.8))],
    });
    expect(open(mesh)).toBe(0);
  });
});
