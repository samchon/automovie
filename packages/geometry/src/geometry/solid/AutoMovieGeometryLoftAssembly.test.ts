import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "./AutoMovieGeometryLoftAssembly";

/** Points round every exact shape, and the angle between two of them. */
const COUNT: number = 48;
const STEP: number = 2 * Math.PI / COUNT;

/** What a disturbance of a C2 cubic keeps from one knot to the next. */
const FADE: number = 2 - Math.sqrt(3);

/** Largest miss of a C2 cubic between points a step apart on a circle (Hall and Meyer 1976). */
const bend = (radius: number, step: number = STEP): number => 5 / 384 * step ** 4 * radius;

/** What a natural end takes from the bend of a circle some knots before it. */
const loose = (radius: number, knots: number, step: number = STEP): number => radius * step ** 2 / 8 * FADE ** knots;

/** Fastest change of curvature along such a cubic: its third derivative is off by half a step of the fourth. */
const kink = (radius: number, step: number = STEP): number => step / (2 * radius ** 2);

/**
 * Radius of the circle round a flat sample, a right triangle whose legs are two details at most.
 * They are longer only where a reading on the skin still misses less than a thousandth of the detail.
 */
const round = (detail: number): number => Math.SQRT2 * detail;

/**
 * Farthest that a reading on the skin is off the lofted surface.
 *
 * A flat sample whose corners lie on a sphere of radius R in a circle of radius r leaves it by
 * s = r^2 / 2R. The normals of its corners lift it by s - s^2 / 2R, so r^4 / 8R^3 is missing.
 * Where the curvature changes along the surface by c, the lift misses a twelfth of the mean
 * of c d^3 over the corners at the distances d, whose cubes have a mean below 1.03 r^3.
 */
const lift = (radius: number, detail: number, change: number = kink(radius)): number =>
  round(detail) ** 4 / (8 * radius ** 3) + change * round(detail) ** 3 / 11;

/** Farthest that a vertex may lie from the lofted surface. It settles to a hundredth of the finest detail. */
const miss = (radius: number, detail: number, finest: number = detail, change?: number): number =>
  lift(radius, detail, change) + finest / 100;

/** What the loft of a ball is off the ball. Its curves run on for three knots behind both tips. */
const offBall = (radius: number): number => 2 * bend(radius) + loose(radius, 3);
const missBall = (radius: number, detail: number, finest: number = detail): number =>
  offBall(radius) + miss(radius, detail, finest);

/**
 * Detail for which no face leaves a surface of this radius of curvature by more than d.
 *
 * The centre of a face lies the sum of its squared edges over 18 radii inside a sphere.
 * An edge joins two neighbouring cells of at most four details, so it is no longer than
 * their two diagonals.
 */
const detailOf = (radius: number, d: number): number => Math.sqrt(18 * radius * d / 3) / (2 * Math.sqrt(3) * 4);

function ball(centre: AutoMovieVector3Tuple, radius: number, detail: number): AutoMovieGeometryLoftAssembly.ISketch {
  const [x, y, z] = centre;
  return {
    detail,
    rows: Array.from({ length: COUNT / 2 - 1 }, (_, i) => {
      const level: number = STEP * (i + 1);
      return Array.from({ length: COUNT }, (__, j): AutoMovieVector3Tuple => {
        const wide: number = radius * Math.sin(level);
        return [x + wide * Math.cos(STEP * j), y - radius * Math.cos(level), z + wide * Math.sin(STEP * j)];
      });
    }),
    start: [x, y - radius, z],
    end: [x, y + radius, z],
  };
}

/** An upright post of 25 sketches a metre apart. What its ends disturb has faded over eight sketches where |y| <= 4. */
const post = (detail: number, outline: (y: number) => AutoMovieVector3Tuple[], corners: number[] = []): AutoMovieGeometryLoftAssembly.ISketch => ({
  detail, corners, start: [0, -13, 0], end: [0, 13, 0], rows: Array.from({ length: 25 }, (_, i) => outline(i - 12)),
});
const faded = (radius: number): number => radius * FADE ** 8;

const part = (name: string, sketch: AutoMovieGeometryLoftAssembly.ISketch, ...places: AutoMovieGeometryLoftAssembly.IPlace[]): AutoMovieGeometryLoftAssembly.IPart =>
  ({ type: "part", name, sketch, places });

/** The plane that parts left from right, and the place of a part beyond it. */
const MIDDLE: AutoMovieGeometryLoftAssembly.IPlane = { point: [0, 0, 0], normal: [1, 0, 0] };
const ACROSS: AutoMovieGeometryLoftAssembly.IPlace = AutoMovieGeometryLoftAssembly.reflection(MIDDLE);

/** Vertices less edges plus faces of a closed mesh. Every edge has to join two faces that run opposite ways along it. */
function euler({ indices }: AutoMovieGeometryLoftAssembly.IMesh): number {
  const edges: Map<string, number> = new Map();
  for (let k = 0; k < indices.length; k += 3)
    for (let i = 0; i < 3; ++i) {
      const key: string = `${indices[k + i]!}:${indices[k + (i + 1) % 3]!}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  const open: string[] = [...edges].filter(([key, count]) =>
    count !== 1 || edges.get(key.split(":").reverse().join(":")) !== 1).map(([key]) => key);
  expect(open).toEqual([]);
  return new Set(indices).size - edges.size / 2 + indices.length / 3;
}

/** Largest value of a field over the vertices and over the centres of the faces, where it is asked. */
function farthest(
  { positions: p, indices }: AutoMovieGeometryLoftAssembly.IMesh, field: (...at: AutoMovieVector3Tuple) => number,
  asked: (...at: AutoMovieVector3Tuple) => boolean = () => true,
): { vertex: number; face: number } {
  const [far, seen] = [{ vertex: 0, face: 0 }, { vertex: 0, face: 0 }];
  const look = (kind: "vertex" | "face", at: AutoMovieVector3Tuple): void => {
    if (!asked(...at)) return;
    seen[kind]++;
    far[kind] = Math.max(far[kind], Math.abs(field(...at)));
  };
  for (let v = 0; v < p.length; v += 3) look("vertex", [p[v]!, p[v + 1]!, p[v + 2]!]);
  for (let k = 0; k < indices.length; k += 3)
    look("face", [0, 1, 2].map((a) => (p[3 * indices[k]! + a]! + p[3 * indices[k + 1]! + a]! + p[3 * indices[k + 2]! + a]!) / 3) as AutoMovieVector3Tuple);
  expect(Math.min(seen.vertex, seen.face)).toBeGreaterThan(0);
  return far;
}

/** Length of the slope of a field, by central differences. */
function slopeOf(field: (...at: AutoMovieVector3Tuple) => number, at: AutoMovieVector3Tuple): number {
  return Math.hypot(...[0, 1, 2].map((a) => {
    const [low, high]: AutoMovieVector3Tuple[] = [-1, 1].map((side) =>
      at.map((x, i) => x + (i === a ? side * 1e-5 : 0)) as AutoMovieVector3Tuple);
    return (field(...high!) - field(...low!)) / 2e-5;
  }));
}

/** Distance to a sphere. */
const toBall = ([cx, cy, cz]: AutoMovieVector3Tuple, radius: number) => (...[x, y, z]: AutoMovieVector3Tuple): number =>
  Math.hypot(x - cx, y - cy, z - cz) - radius;

function volume({ positions: p, indices }: AutoMovieGeometryLoftAssembly.IMesh): number {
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

/**
 * Two balls of radius 10 whose skins cross. Beside the crossing a face may reach over it, and
 * a vertex settles on both skins by turns: four steps from half a cell, each of which keeps
 * the cosine between the skins.
 *
 * A cut leaves an edge between them that is narrower than a right angle. A ball fills it whose
 * radius is half the diagonal of a cell by the square of that cosine. Its middle stands at the
 * radius over the sine of half the angle from the edge, so both skins pass the ball by the radius
 * less its share by that sine.
 */
const crossed = (apart: number, detail: number) => {
  const cosine: number = Math.abs(1 - apart ** 2 / 200);
  const reach: number = 8 * Math.sqrt(3) * detail;
  return {
    ridge: missBall(10, detail) + cosine ** 4 * detail / 2,
    round: cosine ** 2 * Math.sqrt(3) / 2 * detail * (1 - Math.sqrt((1 - cosine) / 2)),
    clear: (one: number, other: number): boolean => Math.max(Math.abs(one), Math.abs(other)) > reach,
  };
};

/** Longest step between knots whose cubic holds a curve of this fourth derivative. */
const longest = (tolerance: number, fourth: number): number => (384 / 5 * tolerance / fourth) ** (1 / 4);

/**
 * Sketches beside an end that a disturbance of this size needs before it has faded to the tolerance.
 *
 * Elsewhere no two neighbouring steps between kept knots could be one, so together they are
 * longer than the longest step, and at most twice as many knots stay as it asks for.
 */
const held = (size: number, tolerance: number): number => Math.ceil(Math.log(size / tolerance) / -Math.log(FADE));

/** A mesh of a tenth of a deviation has ten times as many faces. Milliseconds. */
const SLOW: number = 60_000;

describe("AutoMovieGeometryLoftAssembly", () => {
  it("meshes one closed loft within the deviation it is asked for", () => {
    const [coarse, fine] = [0.2, 0.02].map((d) => {
      const detail: number = detailOf(10, d);
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("ball", ball([1, 2, 3], 10, detail)));
      expect(euler(mesh)).toBe(2);
      const far = farthest(mesh, toBall([1, 2, 3], 10));
      const near: number = missBall(10, detail);
      expect(far.vertex).toBeLessThanOrEqual(near);
      expect(far.face).toBeLessThanOrEqual(d + near);
      expect(volume(mesh)).toBeGreaterThan(sphere(10 - d - near));
      expect(volume(mesh)).toBeLessThan(sphere(10 + near));
      return far;
    });
    expect(fine!.face).toBeLessThan(coarse!.face);
    // Cells far wider than a face of this deviation still have their vertices on the ball.
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("ball", ball([1, 2, 3], 10, 1.5)));
    expect(euler(mesh)).toBe(2);
    expect(farthest(mesh, toBall([1, 2, 3], 10)).vertex).toBeLessThanOrEqual(missBall(10, 1.5));
  }, SLOW);

  it("keeps a cylinder and a cone between their ends", () => {
    // Both have a radius of at least 6 where they are read. The cone narrows by a quarter metre for each metre.
    for (const narrowing of [0, 0.25]) {
      const [coarse, fine] = [0.2, 0.02].map((d) => {
        const detail: number = detailOf(6, d);
        const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("post", post(detail, (y) => Array.from({ length: COUNT }, (_, j) => {
          const wide: number = 7 - narrowing * y;
          return [wide * Math.cos(STEP * j), y, wide * Math.sin(STEP * j)];
        }))));
        expect(euler(mesh)).toBe(2);
        const far = farthest(mesh, (x, y, z) => (Math.hypot(x, z) - 7 + narrowing * y) / Math.hypot(1, narrowing), (_, y) => Math.abs(y) <= 4);
        // The curvature round a cone changes along it, which shows most between both directions, by 2 / sqrt(3).
        const near: number = bend(8) + faded(10) + miss(6, detail, detail, kink(6) + 2 / Math.sqrt(3) * narrowing / 6 ** 2);
        expect(far.vertex).toBeLessThanOrEqual(near);
        expect(far.face).toBeLessThanOrEqual(d + near);
        return far;
      });
      // Two samples between neighbouring points may already hold both.
      expect(fine!.face).toBeLessThanOrEqual(coarse!.face);
    }
  }, SLOW);

  it.each([1, 10])("reads the rounded distance of a tree in order, in the frame of the caller with %i steps per side", (n) => {
    const side = (f: (v: number) => AutoMovieVector3Tuple): AutoMovieVector3Tuple[] =>
      Array.from({ length: n }, (_, i) => f(10 * i / n - 5));
    const square: AutoMovieGeometryLoftAssembly.ISketch = post(0.5, (y) => [
      ...side((v) => [5, y, v]), ...side((v) => [-v, y, 5]), ...side((v) => [-5, y, -v]), ...side((v) => [v, y, -5]),
    ], [0, n, 2 * n, 3 * n]);
    const box = (name: string, x: number, z: number): AutoMovieGeometryLoftAssembly.IPart =>
      part(name, square, { origin: [x, 2, z], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] });
    const [a, b, c] = [box("first", 0, 0), box("across", 5, -5), box("parallel", 0, 0)];
    const mirror: AutoMovieGeometryLoftAssembly.IPlane = { point: [0, 2, 0], normal: [0, 1, 0] };
    const radius: number = 2;
    const at: AutoMovieVector3Tuple = [5, 2, 0];
    const join = (...children: AutoMovieGeometryLoftAssembly.INode[]): number =>
      AutoMovieGeometryLoftAssembly.prepareDistance({ type: "union", radius, children }, mirror)(at);
    // The compact cubic deepens a square crossing by R/6 and leaves parallel skins level.
    expect.soft(join(a, b)).toBeCloseTo(-radius / 6, 9);
    expect.soft(join(a, c)).toBeCloseTo(0, 9);
    expect.soft(join(a, c, b)).toBeCloseTo(-radius / 6, 9);
    expect.soft(join(a, b, c)).toBeLessThan(-radius / 6);
    expect.soft(AutoMovieGeometryLoftAssembly.prepareDistance({ type: "difference", radius, children: [a, b] })(at)).toBeCloseTo(radius / 6, 9);
  });

  it("reads the signed distance of a part", () => {
    // The lift follows the skin over the foot on the flat sample. A place away from the skin has that foot up
    // to r from the middle of the sample, where the way to it leans by r / 2 over the radius and over the place.
    for (const asked of [1.5, 0.9, 0.09]) {
      const read = AutoMovieGeometryLoftAssembly.prepareDistance(ball([1, 2, 3], 10, asked));
      // The legs are two of these long: two details, or half the way between two points of the sketches.
      const detail: number = Math.max(asked, STEP * 10 / 4);
      for (const far of [8, 10, 13])
        expect(Math.abs(read([1 + far, 2, 3]) - (far - 10)))
          .toBeLessThanOrEqual(offBall(10) + lift(10, detail) + round(detail) ** 2 * Math.abs(1 / far - 1 / 10) / 2);
    }
  });

  it("joins a part with its reflection into one closed body", () => {
    const detail: number = detailOf(10, 0.2);
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([6, 0, 0], 10, detail);
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
      type: "union", radius: 0, children: [part("left", sketch), part("right", sketch, ACROSS)],
    });
    expect(euler(mesh)).toBe(2);
    const [left, right] = [toBall([6, 0, 0], 10), toBall([-6, 0, 0], 10)];
    const { ridge, clear } = crossed(12, detail);
    const field = (...at: AutoMovieVector3Tuple): number => Math.min(left(...at), right(...at));
    expect(farthest(mesh, field).vertex).toBeLessThanOrEqual(ridge);
    expect(farthest(mesh, field, (...at) => clear(left(...at), right(...at))).face).toBeLessThanOrEqual(0.2 + ridge);
    // On either skin the two distances differ by at least three quarters of x, and the last step is half a cell.
    const side: number = 2 * missBall(10, detail) / 0.75 + detail / 2;
    mesh.owners.forEach((owner, v) => {
      const x: number = mesh.positions[3 * v]!;
      if (Math.abs(x) > side) expect(mesh.parts[owner]).toBe(x > 0 ? "left" : "right");
    });
  }, SLOW);

  it("meshes a symmetric body as one half and its reflection", () => {
    // The two limbs cross the plane, touch it and stand apart from it.
    const trunk: AutoMovieGeometryLoftAssembly.ISketch = ball([0, 0, 0], 8, 1.2);
    // Samples lie one step between points apart here when countLoftParts keeps parts = 1 within 2 * detail, and a place between them follows the angle to the second order.
    const edge: number = Math.sqrt(2) * 8 * STEP;
    for (const at of [3, 5, 5.4]) {
      const limb: AutoMovieGeometryLoftAssembly.ISketch = ball([at, 9, 1], 5, 0.8);
      const tree: AutoMovieGeometryLoftAssembly.INode = {
        type: "union", radius: 0.5, children: [part("trunk", trunk), part("left", limb), part("right", limb, ACROSS)],
      };
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(tree, MIDDLE);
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
          const wide: number = Math.hypot(p[3 * w]!, p[3 * w + 2]!);
          if (wide > 2 * edge)
            expect(Math.abs(turn - Math.round(turn))).toBeLessThanOrEqual((edge ** 2 / (8 * (wide - edge) ** 2) + STEP ** 4) / (2 * Math.PI));
        } else expect([c[2 * w], c[2 * w + 1]]).toEqual([c[2 * v], c[2 * v + 1]]);
      }
      expect(euler(mesh)).toBe(euler(AutoMovieGeometryLoftAssembly.mesh(tree)));
      // Where no two skins join, a vertex lies on the closest one. Beside the plane it is held off by a hundredth of its cell.
      // Skins that face each other also join where a ball of half the diagonal of a cell does not pass between them.
      const [body, arm] = [AutoMovieGeometryLoftAssembly.prepareDistance(trunk), AutoMovieGeometryLoftAssembly.prepareDistance(limb)];
      const reads = (...[x, y, z]: AutoMovieVector3Tuple): { far: number; way: AutoMovieVector3Tuple }[] => [
        { far: body([x, y, z]), way: [x, y, z] as AutoMovieVector3Tuple },
        { far: arm([x, y, z]), way: [x - at, y - 9, z - 1] as AutoMovieVector3Tuple },
        { far: arm([-x, y, z]), way: [x + at, y - 9, z - 1] as AutoMovieVector3Tuple },
      ].sort((a, b) => a.far - b.far);
      expect(farthest(mesh, (...of) => reads(...of)[0]!.far, (...of) => {
        const [low, ...others] = reads(...of);
        return Math.abs(of[0]) > 0.04 * 1.2 && others.every(({ far, way }) => {
          const facing: boolean = way.reduce((sum, x, i) => sum + x * low!.way[i]!, 0) < 0;
          return far - low!.far >= (facing ? Math.sqrt(3) * 0.8 : 0.5);
        });
      }).vertex).toBeLessThanOrEqual(0.8 / 100);
    }
  }, SLOW);

  it("stands one part at five places of a star and shapes every arm alike", () => {
    // Five balls round the axis through (3, 1, -2), whose neighbours cross like two balls beside each other.
    const [hub, far, detail]: [AutoMovieVector3Tuple, number, number] = [[3, 1, -2], 10, detailOf(10, 0.2)];
    const places: AutoMovieGeometryLoftAssembly.IPlace[] = AutoMovieGeometryLoftAssembly.turns({ point: hub, direction: [0, 4, 0] }, 5);
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([hub[0] + far, hub[1], hub[2]], 10, detail);
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({ type: "union", radius: 0, children: [part("arm", sketch, ...places)] });
    expect(mesh.parts).toEqual(Array.from({ length: 5 }, () => "arm"));
    // The five balls all hold the hub, so together they are one body without a hole.
    expect(euler(mesh)).toBe(2);
    const middles: AutoMovieVector3Tuple[] = Array.from({ length: 5 }, (_, k) =>
      [hub[0] + far * Math.cos(2 * Math.PI * k / 5), hub[1], hub[2] - far * Math.sin(2 * Math.PI * k / 5)]);
    const reads = (...at: AutoMovieVector3Tuple): number[] => middles.map((middle) => toBall(middle, 10)(...at));
    // Two balls beside each other stand 20 sin 36 degrees apart.
    const { ridge, clear } = crossed(2 * far * Math.sin(Math.PI / 5), detail);
    const field = (...at: AutoMovieVector3Tuple): number => Math.min(...reads(...at));
    const lone = (...at: AutoMovieVector3Tuple): boolean => {
      const [low, next] = reads(...at).sort((a, b) => a - b);
      return clear(low!, next!);
    };
    expect(farthest(mesh, field, lone).vertex).toBeLessThanOrEqual(missBall(10, detail));
    expect(farthest(mesh, field, lone).face).toBeLessThanOrEqual(0.2 + ridge);
    // Every place owns the vertices on its own ball, and its sketches count from its own side.
    const owned: number[] = [0, 0, 0, 0, 0];
    mesh.owners.forEach((owner, v) => {
      const at: AutoMovieVector3Tuple = [mesh.positions[3 * v]!, mesh.positions[3 * v + 1]!, mesh.positions[3 * v + 2]!];
      if (!lone(...at)) return;
      expect(owner).toBe(reads(...at).indexOf(field(...at)));
      owned[owner]!++;
    });
    expect(Math.min(...owned)).toBeGreaterThan(0);
  }, SLOW);

  it("reflects a part and a whole body across a plane anywhere", () => {
    const detail: number = detailOf(10, 0.2);
    const level: AutoMovieGeometryLoftAssembly.IPlane = { point: [5, -7, 2], normal: [0, 0, 3] };
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([1, 3, 8], 10, detail);
    const tree: AutoMovieGeometryLoftAssembly.INode = {
      type: "union", radius: 0, children: [part("front", sketch), part("back", sketch, AutoMovieGeometryLoftAssembly.reflection(level))],
    };
    const [front, back] = [toBall([1, 3, 8], 10), toBall([1, 3, -4], 10)];
    const { ridge, clear } = crossed(12, detail);
    const field = (...at: AutoMovieVector3Tuple): number => Math.min(front(...at), back(...at));
    const lone = (...at: AutoMovieVector3Tuple): boolean => clear(front(...at), back(...at));
    for (const mesh of [AutoMovieGeometryLoftAssembly.mesh(tree), AutoMovieGeometryLoftAssembly.mesh(tree, level)]) {
      expect(euler(mesh)).toBe(2);
      expect(volume(mesh)).toBeGreaterThan(0);
      expect(farthest(mesh, field, lone).vertex).toBeLessThanOrEqual(missBall(10, detail));
      expect(farthest(mesh, field, lone).face).toBeLessThanOrEqual(0.2 + ridge);
      mesh.owners.forEach((owner, v) => {
        const at: AutoMovieVector3Tuple = [mesh.positions[3 * v]!, mesh.positions[3 * v + 1]!, mesh.positions[3 * v + 2]!];
        if (lone(...at)) expect(mesh.parts[owner]).toBe(at[2] > 2 ? "front" : "back");
      });
    }
    // Meshed as one half, the other half is its reflection up to the rounding of the way to the plane and back.
    const { positions: p, normals: n } = AutoMovieGeometryLoftAssembly.mesh(tree, level);
    const half: number = p.length / 2;
    for (let i = 0; i < half; i += 3) {
      expect(Math.abs(p[half + i]! - p[i]!)).toBeLessThanOrEqual(1e-12);
      expect(Math.abs(p[half + i + 1]! - p[i + 1]!)).toBeLessThanOrEqual(1e-12);
      expect(Math.abs(p[half + i + 2]! + p[i + 2]! - 4)).toBeLessThanOrEqual(1e-12);
      expect(Math.abs(n[half + i + 2]! + n[i + 2]!)).toBeLessThanOrEqual(1e-12);
    }
  }, SLOW);

  it("inverts the dominant part's nonuniform chord phases to authored columns", () => {
    const sketch = ball([0, 0, 0], 4, 0.4);
    const oval = { ...sketch, rows: sketch.rows.map((row) =>
      row.map(([x, y, z]): AutoMovieVector3Tuple => [2 * x, y, z])) };
    const tree = part("oval", oval);
    const chords = AutoMovieGeometryLoftAssembly.prepareField(tree);
    const columns = AutoMovieGeometryLoftAssembly.prepareField(tree, undefined, "columns");
    const middle = Math.floor(oval.rows.length / 2);
    for (const index of [0, 3, 12, 23, 47]) {
      const point = oval.rows[middle]![index]!;
      const hit = columns(point);
      const original = chords(point);
      expect(hit.share).toBeGreaterThanOrEqual(0);
      expect(hit.share).toBeLessThan(1);
      const delta = hit.share - index / COUNT;
      expect(Math.abs(delta - Math.round(delta))).toBeLessThan(1e-12);
      expect({ ...hit, share: original.share }).toEqual(original);
      if (index === 3) expect(Math.abs(original.share - hit.share)).toBeGreaterThan(0.01);
    }
  });

  it("gives the normal of the loft at the chart it reports, on a drawn part and on its reflection", () => {
    // An egg of few points. The mean of the normals at its samples is off by more than a thousandth.
    const [cx, cy, cz]: AutoMovieVector3Tuple = [5, 1, -2];
    const egg: AutoMovieGeometryLoftAssembly.ISketch = {
      detail: 3, start: [cx, cy - 10, cz], end: [cx, cy + 10, cz],
      rows: [[-6, 8], [0, 10], [6, 8]].map(([y, wide]) => Array.from({ length: 8 }, (_, j): AutoMovieVector3Tuple =>
        [cx + wide! * Math.cos(Math.PI * j / 4), cy + y!, cz + 1.8 * wide! * Math.sin(Math.PI * j / 4)])),
    };
    const [drawn, reflected] = [AutoMovieGeometryLoftAssembly.prepareField(part("egg", egg)), AutoMovieGeometryLoftAssembly.prepareField(part("egg", egg, ACROSS))];
    const step: number = 1e-5;
    for (const level of [-0.9, 0.2, 1.1]) for (const turn of [0.3, 1.7, 3.1, 5.2]) for (const far of [7, 14]) {
      const [x, y, z]: AutoMovieVector3Tuple = [
        cx + far * Math.cos(level) * Math.cos(turn), cy + far * Math.sin(level), cz + 1.8 * far * Math.cos(level) * Math.sin(turn),
      ];
      const { normal, station, share, distance } = drawn([x, y, z]);
      const wrap = (v: number): number => v - Math.floor(v);
      const at = AutoMovieGeometryLoftAssembly.sample(egg, Float64Array.of(
        station + step, wrap(share), station - step, wrap(share), station, wrap(share + step), station, wrap(share - step)));
      const slope = (k: number, a: number): number => at[3 * k + a % 3]! - at[3 * k + 3 + a % 3]!;
      const across: number[] = [0, 1, 2].map((a) =>
        slope(0, a + 1) * slope(2, a + 2) - slope(0, a + 2) * slope(2, a + 1));
      // The egg bulges everywhere, so its normal points away from the middle.
      const outward: number = Math.sign(across[0]! * (at[0]! - cx) + across[1]! * (at[1]! - cy) + across[2]! * (at[2]! - cz));
      const size: number = outward * Math.hypot(...across);
      expect(Math.hypot(...normal.map((v, a) => v - across[a]! / size))).toBeLessThan(1e-6);
      const other = reflected([-x, y, z]);
      expect([other.distance, other.station, other.share]).toEqual([distance, station, share]);
      expect(Math.hypot(other.normal[0] + normal[0], other.normal[1] - normal[1], other.normal[2] - normal[2])).toBeLessThan(1e-14);
    }
    // At a tip the loft runs in every direction round it, and the mean of the samples beside it stays.
    drawn([cx, cy - 11, cz]).normal.forEach((v, a) => expect(v).toBeCloseTo(a === 1 ? -1 : 0, 9));
  });

  it("returns the world slope and chart of each active union and cut on a placed field", () => {
    const detail = detailOf(10, 0.2);
    const cutter = ball([12, 0, 0], 4, detail);
    const tree: AutoMovieGeometryLoftAssembly.INode = {
      type: "difference", radius: 0, children: [
        { type: "union", radius: 0, children: [
          part("body", ball([0, 0, 0], 10, detail)),
          part("boss", ball([0, 8, 0], 5, detail)),
        ] },
        part("cutter", cutter, AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, 1)[0]!, ACROSS),
      ],
    };
    const read = AutoMovieGeometryLoftAssembly.prepareField(tree, MIDDLE);
    const distance = AutoMovieGeometryLoftAssembly.prepareDistance(tree, MIDDLE);
    for (const sign of [1, -1]) {
      const sample: AutoMovieVector3Tuple = [9 * sign, 0, 0];
      const hit = read(sample);
      expect(hit.distance).toBe(distance(sample));
      expect(hit.distance).toBeGreaterThan(0);
      expect(hit.part).toBe("cutter");
      expect(hit.normal[0] * sign).toBeGreaterThan(0.99);
      const chart = new Float64Array([hit.station, hit.share - Math.floor(hit.share)]);
      expect(Math.abs(AutoMovieGeometryLoftAssembly.sample(cutter, chart)[0]! - 8)).toBeLessThan(detail);
      expect(read([7 * sign, 0, 0]).distance).toBeLessThan(0);
    }
    expect(read([0, 12, 0]).part).toBe("boss");
    expect(read([0, 12, 0]).distance).toBeLessThan(0);
    expect(read([0, -9, 0]).part).toBe("body");
  });

  it("cuts a part away with an outward surface in the opening", () => {
    const detail: number = detailOf(10, 0.2);
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
      type: "difference", radius: 0, children: [part("body", ball([0, 0, 0], 10, detail)), part("cut", ball([12, 0, 0], 10, detail))],
    });
    expect(euler(mesh)).toBe(2);
    const [body, away] = [toBall([0, 0, 0], 10), toBall([12, 0, 0], 10)];
    const { ridge, round: edge, clear } = crossed(12, detail);
    const field = (...at: AutoMovieVector3Tuple): number => Math.max(body(...at), -away(...at));
    const lone = farthest(mesh, field, (...at) => clear(body(...at), away(...at)));
    expect(lone.vertex).toBeLessThanOrEqual(missBall(10, detail));
    expect(lone.face).toBeLessThanOrEqual(0.2 + ridge);
    expect(farthest(mesh, field).vertex).toBeLessThanOrEqual(ridge + edge);
    // The opening faces the middle of what was cut away.
    mesh.owners.forEach((owner, v) => {
      if (mesh.parts[owner] === "cut") expect(mesh.normals[3 * v]!).toBeGreaterThan(0);
    });
  }, SLOW);

  it("rounds a join by the compact cubic within its radius", () => {
    const [one, other] = [toBall([6, 0, 0], 10), toBall([-6, 0, 0], 10)];
    /**
     * The zero of this field is the joined skin: a cubic by the sine between both skins and their mean by the cosine.
     * The mean is as narrow as the turn between them, the radius by the sine.
     */
    const field = (...at: AutoMovieVector3Tuple): number => {
      const [a, b] = [one(...at), other(...at)];
      const [x, y, z] = at;
      const cosine: number = (x * x - 36 + y * y + z * z) / ((a + 10) * (b + 10));
      const h: number = Math.max(0, 1 - Math.abs(a - b) / 4);
      const level: number = Math.max(0, 1 - Math.abs(a - b) / (4 * Math.sqrt(1 - cosine ** 2)));
      const shared: number = Math.max(0, cosine) ** 2;
      return Math.min(a, b) + shared * level * level / 2 * Math.abs(a - b) - (1 - cosine ** 2) * h ** 3 * 4 / 6;
    };
    for (const detail of [0.4, 0.2]) {
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
        type: "union", radius: 4, children: [part("a", ball([6, 0, 0], 10, detail)), part("b", ball([-6, 0, 0], 10, detail))],
      });
      expect(euler(mesh)).toBe(2);
      expect(farthest(mesh, (...at) => field(...at) / Math.max(1, slopeOf(field, at))).vertex).toBeLessThanOrEqual(missBall(10, detail));
    }
    // Wider cells leave the skins alone as well where they do not join.
    const wide: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
      type: "union", radius: 4, children: [part("a", ball([6, 0, 0], 10, 1.5)), part("b", ball([-6, 0, 0], 10, 1.5))],
    });
    expect(euler(wide)).toBe(2);
    expect(farthest(wide, (...at) => Math.min(one(...at), other(...at)), (...at) => Math.abs(one(...at) - other(...at)) > 4.2).vertex)
      .toBeLessThanOrEqual(missBall(10, 1.5));
  }, SLOW);

  it("closes a wide blend, which is steeper than a distance", () => {
    const balls: [AutoMovieVector3Tuple, number, number][] = [
      [[-1.5, -0.3, -0.3], 2.4, 1.2], [[-2.3, 0.5, 5.2], 2.9, 0.6], [[5.7, -2.1, -1.3], 6.2, 1.2],
    ];
    euler(AutoMovieGeometryLoftAssembly.mesh({
      type: "union", radius: 7.9, children: balls.map((of, i) => part(`ball${i}`, ball(...of))),
    }));
  });

  it("turns a ring of sketches about the points they share", () => {
    // Every sketch is half of a disk, from one pole along the skin to the other and back inside.
    const side: number = COUNT / 2;
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: COUNT }, (_, k) => [
      ...Array.from({ length: side + 1 }, (__, j): AutoMovieVector3Tuple => {
        const wide: number = j % side ? 10 * Math.sin(STEP * j) : 0;
        return [wide * Math.cos(STEP * k), 10 * Math.cos(STEP * j), wide * Math.sin(STEP * k)];
      }),
      [0, -4, 0], [0, 4, 0],
    ]);
    for (const detail of [1.5, detailOf(10, 0.2)]) {
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("ball", { rows, corners: [0, side], detail }));
      expect(euler(mesh)).toBe(2);
      // The curve of a sketch ends at each pole, where it has lost its bend.
      const near: number = 2 * bend(10) + loose(10, 0) + miss(10, detail);
      const far = farthest(mesh, toBall([0, 0, 0], 10));
      expect(far.vertex).toBeLessThanOrEqual(near);
      // Between its vertices the finer mesh stays within its deviation.
      if (detail < 1) {
        expect(far.face).toBeLessThanOrEqual(0.2 + near);
        expect(volume(mesh)).toBeGreaterThan(sphere(10 - 0.2 - near));
      }
      expect(volume(mesh)).toBeLessThan(sphere(10 + near));
      // A curve without its bend at the end of a step turns away by half of the step.
      let facing: number = 1;
      for (let v = 0; v < mesh.positions.length; v += 3) {
        const [p, n]: number[][] = [mesh.positions, mesh.normals].map((of) => [...of.slice(v, v + 3)]);
        facing = Math.min(facing, p!.reduce((sum, x, a) => sum + x * n![a]!, 0) / Math.hypot(...p!));
      }
      expect(facing).toBeGreaterThanOrEqual(Math.cos(STEP / 2 + (detail / 10) ** 2));
    }
  }, SLOW);

  it("does not swell where one part runs on in another", () => {
    for (const detail of [1.5, 0.4]) {
      const children: AutoMovieGeometryLoftAssembly.INode[] = [part("a", ball([0, 0, 0], 10, detail)), part("b", ball([0, 0, 0], 10, detail))];
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({ type: "union", radius: 4, children });
      expect(euler(mesh)).toBe(2);
      expect(farthest(mesh, toBall([0, 0, 0], 10)).vertex).toBeLessThanOrEqual(missBall(10, detail));
    }
  }, SLOW);

  it("keeps parts apart that face each other across a gap", () => {
    // Skins that face each other join over four cells of width w. Each stands g before the plane between them,
    // so g - x - (1 - 2 x / w)^2 w / 4 = 0 on the axis, and nowhere are they closer to it.
    const [w, g] = [4 * 0.5, 0.6];
    const children: AutoMovieGeometryLoftAssembly.INode[] = [part("a", ball([5 + g, 0, 0], 5, 0.5)), part("b", ball([-5 - g, 0, 0], 5, 0.5))];
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({ type: "union", radius: 3, children });
    expect(euler(mesh)).toBe(4);
    let least: number = Infinity;
    for (let v = 0; v < mesh.positions.length; v += 3) least = Math.min(least, Math.abs(mesh.positions[v]!));
    expect(least).toBeGreaterThanOrEqual(Math.sqrt(w * g - w * w / 4) - missBall(5, 0.5));
  });

  it("keeps a sketch round beside sketches with uneven steps", () => {
    // The points of every other sketch crowd to one side of the same circle, up to 1.7 steps apart.
    for (const detail of [0.8, 0.2]) {
      const sketch: AutoMovieGeometryLoftAssembly.ISketch = post(detail, (y) => Array.from({ length: COUNT }, (_, j) => {
        const even: number = STEP * j;
        const turn: number = y % 2 ? even : even + 0.7 * Math.sin(even);
        return [10 * Math.cos(turn), y, 10 * Math.sin(turn)];
      }));
      expect(euler(AutoMovieGeometryLoftAssembly.mesh(part("post", sketch)))).toBe(2);
      // On a sketch itself its neighbours have no say, and the normals lift its flat samples onto the circle.
      const read = AutoMovieGeometryLoftAssembly.prepareDistance(sketch);
      let far: number = 0;
      for (const y of [-4, -3, 0, 3, 4])
        for (let k = 0; k < 360; ++k)
          far = Math.max(far, Math.abs(read([10 * Math.cos(k * Math.PI / 180), y, 10 * Math.sin(k * Math.PI / 180)])));
      expect(far).toBeLessThanOrEqual(bend(10, 1.7 * STEP) + lift(10, detail, kink(10, 1.7 * STEP)));
    }
  }, SLOW);

  it("turns sharply at the corners of a sketch and only there", () => {
    const square: [number, number][] = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    const detail: number = 0.2;
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("post", post(
      detail, (y) => square.map(([x, z]): AutoMovieVector3Tuple => [5 * x, y, 5 * z]), [0, 2, 4, 6])));
    expect(euler(mesh)).toBe(2);
    // The sides are flat, so only the ends of the post and the settling move a vertex.
    const middle = (_: number, y: number): boolean => Math.abs(y) <= 4;
    const near: number = faded(Math.SQRT2 * 5) + detail / 100;
    expect(farthest(mesh, (x, _, z) => Math.max(Math.abs(x), Math.abs(z)) - 5, middle).vertex).toBeLessThanOrEqual(near);
    // A cell on the edge has a vertex, which lies no farther from the edge than the cell is wide across.
    const reach: number = farthest(mesh, (x, _, z) => Math.hypot(x, z), middle).vertex;
    expect(reach).toBeGreaterThanOrEqual(Math.hypot(5, 5 - Math.sqrt(3) * detail) - near);
  }, SLOW);

  it("drops sketches and points that the loft through the others holds", () => {
    // A bent tube of growing width, drawn far denser than its curves need.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [level, turn] = [i / 40, Math.PI * j / 24];
      const wide: number = 12 + 5 * level + 3 * Math.sin(5 * level);
      return [20 * level * level + wide * Math.cos(turn), 80 * level, 0.7 * wide * Math.sin(turn)];
    }));
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = { detail: 2, rows, start: [0, -6, 0], end: [20, 86, 0] };
    const tolerance: number = 0.1;
    const kept = AutoMovieGeometryLoftAssembly.reduce(sketch, tolerance);
    // Fourth derivatives along the tube, 3 * 5^4, and round it, at most the width.
    expect(kept.rows.length).toBeLessThanOrEqual(2 / longest(tolerance, 3 * 5 ** 4) + 2 * held(17, tolerance));
    expect(kept.points.length).toBeLessThanOrEqual(2 * 2 * Math.PI / longest(tolerance, 12 + 5 + 3));
    const field = (x: number, y: number, z: number): number => {
      const level: number = y / 80;
      return Math.hypot(x - 20 * level * level, z / 0.7) - (12 + 5 * level + 3 * Math.sin(5 * level));
    };
    // The narrowest bend is 0.49 of the width. The curvature of such an ellipse changes round it by 2.1 over the
    // squared width at most. Along the tube it changes with the width, by a quarter for each step, and with the
    // third derivative of the outline. The cubic between the kept points adds its own change.
    const narrow: number = 0.49 * 12;
    const change: number = 2.1 / 12 ** 2 + 2 / Math.sqrt(3) * 0.25 / (0.49 * 12 ** 2) + 3 * 5 ** 3 / 80 ** 3
      + kink(narrow, longest(tolerance, 12 + 5));
    // The sketches and the points round them each go within the tolerance.
    for (const detail of [2, 1]) {
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("tube", { ...sketch, detail, rows: kept.places }));
      expect(farthest(mesh, (...at) => field(...at) / slopeOf(field, at), (_, y) => y >= 4 && y <= 76).vertex)
        .toBeLessThanOrEqual(2 * tolerance + miss(narrow, detail, detail, change));
    }
  }, SLOW);

  it("drops reflected points in pairs and keeps pinned ones", () => {
    const rows: AutoMovieVector3Tuple[][] = [0, 5, 10, 15, 20].map((y) => Array.from({ length: 40 }, (_, j) =>
      [10 * Math.sin(Math.PI * j / 20), y, 14 * Math.cos(Math.PI * j / 20)]));
    const { points } = AutoMovieGeometryLoftAssembly.reduce(
      { detail: 2, rows, start: [0, -4, 0], end: [0, 24, 0] }, 0.1, { mirror: "points", pinned: [7] });
    // The pinned point, its reflection and the two on the plane stay besides.
    expect(points.length).toBeLessThanOrEqual(2 * 2 * Math.PI / longest(0.1, 14) + 4);
    expect(points).toContain(7);
    for (const j of points) expect(points).toContain((40 - j) % 40);
  });

  it("spends no sketch on points that slide along the skin", () => {
    // The points swing round a plain tube of radius 40 by up to 2 millimetres.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const turn: number = Math.PI * j / 24 + 0.05 * Math.sin(i);
      return [40 * Math.cos(turn), 5 * i, 40 * Math.sin(turn)];
    }));
    const kept = AutoMovieGeometryLoftAssembly.reduce({ detail: 5.6, rows, start: [0, -20, 0], end: [0, 220, 0] }, 0.35);
    // The tube is straight, so only its ends ask for sketches, and six knots are the fewest of a closed line.
    expect(kept.rows.length).toBeLessThan(2 * held(40, 0.35) + 6);
    const far: number = Math.max(...kept.places.flat().map(([x, , z]) => Math.abs(Math.hypot(x, z) - 40)));
    expect(far).toBeLessThanOrEqual(2 * 0.35);
  });

  it("lets go of waves where the skin has slack and nowhere else", () => {
    // A tube of radius 40 with waves of one millimetre. The upper half has slack for them.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 41 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [wide, turn] = [40 + Math.sin(Math.PI * i / 4), Math.PI * j / 24];
      return [wide * Math.cos(turn), 5 * i, wide * Math.sin(turn)];
    }));
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = { detail: 5.6, rows, start: [0, -20, 0], end: [0, 220, 0] };
    const slack: number[][] = rows.map((row, i) => row.map(() => (i > 20 ? 3 : 0)));
    const [firm, loose] = [AutoMovieGeometryLoftAssembly.reduce(sketch, 0.35), AutoMovieGeometryLoftAssembly.reduce(sketch, 0.35, { slack })];
    const count = (kept: typeof firm, upper: boolean): number => kept.rows.filter((r) => r > 20 === upper).length;
    // A wave of eight sketches that is higher than the tolerance needs two of them in every period.
    const waves: number = 2 * 20 / 8;
    expect(count(firm, true)).toBeGreaterThanOrEqual(waves);
    expect(count(loose, true)).toBeLessThan(count(firm, true));
    for (const kept of [firm, loose]) expect(count(kept, false)).toBeGreaterThanOrEqual(waves);
    // The loft through what stays passes every dropped point within the tolerance, and within the slack where
    // it has some. The sketches and the points round them each go so far. The curvature changes by the third
    // derivative of the waves, and between knots half a wave apart by half of pi as much again. The change
    // round the tube is far below the rest of four times that derivative.
    const change: number = 4 * (Math.PI / 20) ** 3;
    const off = (kept: typeof firm, eased: boolean): number[] => {
      const read = AutoMovieGeometryLoftAssembly.prepareDistance({ ...sketch, detail: 1, rows: kept.places });
      return rows.map((row, i) => Math.max(...row.map((at) => Math.abs(read(at))))
        - 2 * (0.35 + (eased ? slack[i]![0]! : 0)) - lift(39, 1, change));
    };
    expect(Math.max(...off(firm, false))).toBeLessThanOrEqual(0);
    expect(Math.max(...off(loose, true))).toBeLessThanOrEqual(0);
  }, SLOW);

  it("keeps the widest and narrowest sketches and the ends of their axes", () => {
    // Widest at sketch 11 and narrowest at sketch 33 of an ellipse.
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 45 }, (_, i) => Array.from({ length: 48 }, (__, j) => {
      const [wide, turn] = [20 + 6 * Math.sin(Math.PI * i / 22), Math.PI * j / 24];
      return [wide * Math.cos(turn), 3 * i, 0.7 * wide * Math.sin(turn)];
    }));
    const kept = AutoMovieGeometryLoftAssembly.reduce(
      { detail: 2, rows, start: [0, -8, 0], end: [0, 140, 0] }, 0.5, { prominence: 2 });
    expect(kept.rows).toEqual(expect.arrayContaining([11, 33]));
    expect(kept.points).toEqual(expect.arrayContaining([0, 12, 24, 36]));
  });

  it("closes sketches without ends into a ring", () => {
    // The curvature along the ring changes round the tube, by 10 sin v / (3 (10 + 3 cos v)^2).
    const change: number = kink(3) + 2 / Math.sqrt(3) * 10 / (3 * 7 ** 2);
    const [coarse, fine] = [0.5, 0.05].map((d) => {
      const detail: number = detailOf(3, d);
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(part("ring", {
        detail, rows: Array.from({ length: COUNT }, (_, i) => Array.from({ length: COUNT }, (__, j): AutoMovieVector3Tuple => {
          const wide: number = 10 + 3 * Math.cos(STEP * j);
          return [wide * Math.cos(STEP * i), 3 * Math.sin(STEP * j), wide * Math.sin(STEP * i)];
        })),
      }));
      expect(euler(mesh)).toBe(0);
      const far = farthest(mesh, (x, y, z) => Math.hypot(Math.hypot(x, z) - 10, y) - 3);
      const near: number = bend(13) + bend(3) + miss(3, detail, detail, change);
      expect(far.vertex).toBeLessThanOrEqual(near);
      expect(far.face).toBeLessThanOrEqual(d + near);
      const ring = (radius: number): number => 2 * Math.PI ** 2 * 10 * radius ** 2;
      expect(volume(mesh)).toBeGreaterThan(ring(3 - d - near));
      expect(volume(mesh)).toBeLessThan(ring(3 + d + near));
      return far;
    });
    expect(fine!.face).toBeLessThan(coarse!.face);
  }, SLOW);

  it("gives sheets that pass through one cell a vertex each", () => {
    // The walls and gaps between the balls are thinner than the finest cells.
    for (const type of ["union", "difference"] as const)
      for (const apart of [9.6, 9.9, 10, 10.1, 10.4]) {
        const children: AutoMovieGeometryLoftAssembly.INode[] = [
          part("a", ball([0, 0, 0], 10, 2)),
          part("b", ball(type === "union" ? [apart, 6, 17] : [apart - 9.7, 0.2, 0.1], type === "union" ? 10 : 9.8, 2)),
        ];
        const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({ type, radius: 0, children });
        euler(mesh);
        const next: Map<number, number>[] = Array.from({ length: mesh.positions.length / 3 }, () => new Map());
        for (let k = 0; k < mesh.indices.length; ++k) {
          const base: number = k - k % 3;
          const [a, b, c] = [0, 1, 2].map((i) => mesh.indices[base + (k + i) % 3]!) as [number, number, number];
          next[a]!.set(b, c);
        }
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
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
      type: "union", radius: 1, children: [part("coarse", ball([0, 0, 0], 20, 6)), part("fine", ball([19, 3, 1], 4, 0.8))],
    });
    expect(euler(mesh)).toBe(2);
  });

  it("verifies reflection, turns, prepareDistance, reduce and mesh across scales and refusals", () => {
    let first: readonly [number, number] | undefined;
    for (const scale of [0.1, 1, 10]) {
      const refl = AutoMovieGeometryLoftAssembly.reflection({ point: [scale, 0, 0], normal: [1, 0, 0] });
      expect(refl.origin[0]).toBeCloseTo(2 * scale, 10);
      expect(refl.axes[0]![0]).toBeCloseTo(-1, 10);

      const places = AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, 4);
      expect(places.length).toBe(4);
      expect(places[0]!.axes[0]![0]).toBeCloseTo(1, 10);
      expect(places[2]!.axes[0]![0]).toBeCloseTo(-1, 10);

      const r: number = 2 * scale;
      const smallBall: AutoMovieGeometryLoftAssembly.ISketch = {
        detail: r,
        rows: [
          [
            [r * 0.7, -r * 0.7, 0], [0, -r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7, 0], [0, -r * 0.7, -r * 0.7],
          ],
          [
            [r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r],
          ],
          [
            [r * 0.7, r * 0.7, 0], [0, r * 0.7, r * 0.7], [-r * 0.7, r * 0.7, 0], [0, r * 0.7, -r * 0.7],
          ],
        ],
        start: [0, -r, 0],
        end: [0, r, 0],
      };
      const dist = AutoMovieGeometryLoftAssembly.prepareDistance(smallBall);
      expect(dist([0, 0, 0])).toBeLessThan(0);
      expect(dist([3 * r, 0, 0])).toBeGreaterThan(0);

      const relative = [dist([0, 0, 0]) / r, dist([3 * r, 0, 0]) / r] as const;
      first ??= relative;
      expect(relative[0]).toBeCloseTo(first[0], 10);
      expect(relative[1]).toBeCloseTo(first[1], 10);

      const reduced = AutoMovieGeometryLoftAssembly.reduce(smallBall, 0.2 * r);
      expect(reduced.rows.length).toBeGreaterThanOrEqual(2);
      expect(reduced.points.length).toBeGreaterThanOrEqual(4);

      const built = AutoMovieGeometryLoftAssembly.mesh({ type: "part", name: "b", sketch: smallBall });
      expect(built.indices.length).toBeGreaterThan(0);
    }

    expect(() => AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [0, 0, 0] })).toThrow(RangeError);
    expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 0, 0] }, 4)).toThrow(RangeError);
    expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, 0)).toThrow(RangeError);
  });
});

it("builds one distance loft per shared sketch across placements and retained probes", () => {
  for (const count of [4, 8]) {
    const make = (radius: number) => {
      const source = ball([0, 0, 0], radius, 0.25);
      let builds = 0;
      const sketch = { ...source, get start() { ++builds; return source.start!; } };
      const read = AutoMovieGeometryLoftAssembly.prepareDistance({
        type: "union", radius: 0,
        children: Array.from({ length: count }, (_, i) => ({
          type: "part", name: String(i), sketch,
          places: [{ axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [5 * i, 0, 0] }],
        })),
      });
      expect(builds).toBe(1);
      return () => {
        const values = Array.from({ length: count }, (_, i) => read([5 * i, 2, 0]));
        expect(builds).toBe(1);
        for (const distance of values) expect(distance).toBeCloseTo(2 - radius, 10);
        return values;
      };
    };
    const original = make(1);
    const before = original();
    const changed = make(1.5);
    expect(changed()).toEqual(make(1.5)());
    expect(original()).toEqual(before);
    expect(original()).toEqual(make(1)());
  }
});

it("uses grid fast path for single-part mesh and prepareNet, transforms mirrored meshes in place, and matches fresh across edit and undo", () => {
  const makeBall = (radius: number): AutoMovieGeometryLoftAssembly.ISketch => {
    const places = [0.25, 0.5, 0.75];
    return {
      detail: 1.5,
      places,
      start: [0, -radius, 0],
      end: [0, radius, 0],
      rows: places.map((share) =>
        Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
          const wide = radius * Math.sin(Math.PI * share);
          const a = (2 * Math.PI * j) / 12;
          return [wide * Math.cos(a), -radius * Math.cos(Math.PI * share), wide * Math.sin(a)];
        }),
      ),
    };
  };

  // Single unmirrored part skips contouring via meshLoftGrid in both mesh() and prepareNet().
  const singleTree: AutoMovieGeometryLoftAssembly.INode = { type: "part", name: "solo", sketch: makeBall(6) };
  const soloMesh = AutoMovieGeometryLoftAssembly.mesh(singleTree);
  const { mesh: netMesh, net } = AutoMovieGeometryLoftAssembly.prepareNet(singleTree);
  expect(soloMesh.contour?.clearRunsFound).toBe(0);
  expect(soloMesh.contour?.cellsSkipped).toBe(0);
  expect(netMesh.contour?.clearRunsFound).toBe(0);
  expect(netMesh.contour?.cellsSkipped).toBe(0);
  expect(netMesh.positions).toEqual(soloMesh.positions);
  expect(netMesh.indices).toEqual(soloMesh.indices);

  // Carry the single-part net to a resized sketch, then restore and check fresh parity.
  const resized = AutoMovieGeometryLoftAssembly.carry(net, { type: "part", name: "solo", sketch: makeBall(7.5) });
  expect(resized.incompatible).toBeNull();
  if (resized.incompatible === null) {
    expect(resized.lost).toEqual([]);
    expect(resized.turned.count).toBe(0);
    expect(resized.positions).not.toEqual(netMesh.positions);
  }
  const restored = AutoMovieGeometryLoftAssembly.carry(net, singleTree);
  expect(restored.incompatible).toBeNull();
  if (restored.incompatible === null) {
    expect(restored.lost).toEqual([]);
    for (let i = 0; i < netMesh.positions.length; ++i) {
      expect(Math.abs(restored.positions[i]! - netMesh.positions[i]!)).toBeLessThan(1e-6);
    }
  }

  // Mirrored assembly across a tilted plane exercises in-place turnBack and edit/undo parity.
  const tiltedPlane: AutoMovieGeometryLoftAssembly.IPlane = { point: [2, 1, 0], normal: [0, 0, 1] };
  const makePair = (offsetZ: number): AutoMovieGeometryLoftAssembly.IBlend => {
    const sk = makeBall(5);
    const shifted: AutoMovieGeometryLoftAssembly.ISketch = {
      ...sk,
      start: [0, -5, offsetZ],
      end: [0, 5, offsetZ],
      rows: sk.rows.map((r) => r.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, z + offsetZ])),
    };
    return {
      type: "union",
      radius: 1,
      children: [
        { type: "part", name: "a", sketch: shifted },
        { type: "part", name: "b", sketch: shifted, places: [AutoMovieGeometryLoftAssembly.reflection(tiltedPlane)] },
      ],
    };
  };
  let builds = 0;
  const pairBase = makePair(3);
  const countedPair: AutoMovieGeometryLoftAssembly.IBlend = {
    ...pairBase,
    children: pairBase.children.map((ch) =>
      ch.type === "part"
        ? {
            ...ch,
            sketch: {
              ...ch.sketch,
              get start() {
                ++builds;
                return ch.sketch.start!;
              },
            },
          }
        : ch,
    ),
  };
  const mirrored = AutoMovieGeometryLoftAssembly.mesh(countedPair, tiltedPlane);
  expect(mirrored.turned.count).toBe(0);
  expect(builds).toBe(2);
  const mirroredEdit = AutoMovieGeometryLoftAssembly.mesh(makePair(4), tiltedPlane);
  expect(mirroredEdit.positions).not.toEqual(mirrored.positions);
  const mirroredUndo = AutoMovieGeometryLoftAssembly.mesh(makePair(3), tiltedPlane);
  expect(mirroredUndo.positions).toEqual(mirrored.positions);
  expect(mirroredUndo.indices).toEqual(mirrored.indices);
});

it("verifies reflection, turns, reduce, carry reuse and prepareDistance pruning boundaries with edit/undo parity", () => {
  // reflection: refuses zero normal, normalizes arbitrary-scale normals, stays involutive across extreme scales.
  expect(() => AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [0, 0, 0] })).toThrow(RangeError);
  for (const s of [1e-6, 1, 1e6]) {
    const unit = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 3 * s], normal: [0, 0, 1] });
    const scaled = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 3 * s], normal: [0, 0, 7 * s] });
    expect(scaled.origin[2]).toBeCloseTo(unit.origin[2], 6);
    expect(scaled.axes).toEqual(unit.axes);
    // Applying reflection twice returns the original point.
    const apply = (place: AutoMovieGeometryLoftAssembly.IPlace, p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
      place.origin[0] + place.axes[0][0] * p[0] + place.axes[1][0] * p[1] + place.axes[2][0] * p[2],
      place.origin[1] + place.axes[0][1] * p[0] + place.axes[1][1] * p[1] + place.axes[2][1] * p[2],
      place.origin[2] + place.axes[0][2] * p[0] + place.axes[1][2] * p[1] + place.axes[2][2] * p[2],
    ];
    const probe: AutoMovieVector3Tuple = [2 * s, -s, 5 * s];
    const twice = apply(unit, apply(unit, probe));
    expect(Math.abs(twice[0] - probe[0])).toBeLessThanOrEqual(1e-10 * s);
    expect(Math.abs(twice[1] - probe[1])).toBeLessThanOrEqual(1e-10 * s);
    expect(Math.abs(twice[2] - probe[2])).toBeLessThanOrEqual(1e-10 * s);
  }

  // turns: refuses count <= 0, non-integer count, and zero-length axis; emits exact count frames.
  expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, 0)).toThrow(RangeError);
  expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, -2)).toThrow(RangeError);
  expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 1, 0] }, 1.5)).toThrow(RangeError);
  expect(() => AutoMovieGeometryLoftAssembly.turns({ point: [0, 0, 0], direction: [0, 0, 0] }, 4)).toThrow(RangeError);
  for (const count of [4, 8]) {
    const turnsA = AutoMovieGeometryLoftAssembly.turns({ point: [1, 2, 3], direction: [0, 1, 0] }, count);
    const turnsB = AutoMovieGeometryLoftAssembly.turns({ point: [1, 2, 3], direction: [0, 1, 0] }, count);
    expect(turnsA.length).toBe(count);
    expect(turnsA).toEqual(turnsB);
  }

  // reduce: drops redundant rows on a straight cylinder, refuses a negative tolerance, preserves input immutability & edit/undo parity.
  const makeTube = (radius: number): AutoMovieGeometryLoftAssembly.ISketch => ({
    detail: 0.5,
    start: [0, -1, 0],
    end: [0, 11, 0],
    rows: Array.from({ length: 11 }, (_, r) =>
      Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
        const a = (2 * Math.PI * j) / 16;
        return [radius * Math.cos(a), r, radius * Math.sin(a)];
      }),
    ),
  });
  const tube = makeTube(4);
  const snapshot = JSON.stringify(tube);
  expect(() => AutoMovieGeometryLoftAssembly.reduce(tube, -0.1)).toThrow(RangeError);
  const reduced = AutoMovieGeometryLoftAssembly.reduce(tube, 0.25);
  expect(reduced.rows.length).toBeLessThan(tube.rows.length);
  expect(JSON.stringify(tube)).toBe(snapshot);
  const reducedEdited = AutoMovieGeometryLoftAssembly.reduce(makeTube(6), 0.25);
  expect(reducedEdited.places).not.toEqual(reduced.places);
  expect(AutoMovieGeometryLoftAssembly.reduce(makeTube(4), 0.25)).toEqual(reduced);

  // prepareDistance: single preparation reused across near and distant queries with bounded part pruning.
  for (const count of [4, 8]) {
    const sk = makeTube(2);
    let builds = 0;
    const tree: AutoMovieGeometryLoftAssembly.INode = {
      type: "union",
      radius: 0.2,
      children: Array.from({ length: count }, (_, i): AutoMovieGeometryLoftAssembly.IPart => ({
        type: "part",
        name: `p${i}`,
        sketch: {
          ...sk,
          get start() {
            ++builds;
            return sk.start!;
          },
        },
        places: [{ origin: [i * 30, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }],
      })),
    };
    const dist = AutoMovieGeometryLoftAssembly.prepareDistance(tree);
    expect(builds).toBe(count);
    const farDist = dist([1000, 5, 0]);
    const nearDist = dist([0, 5, 2]);
    expect(builds).toBe(count);
    expect(farDist).toBeGreaterThan(700);
    expect(Math.abs(nearDist)).toBeLessThan(0.2);
  }
});
