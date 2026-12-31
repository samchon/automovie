import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieQuaternion,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import type { ISurfaceMeeting } from "./ISurfaceMeeting";
import { meetSurfaceLine } from "./meetSurfaceLine";
import { prepareSurfaceLine } from "./prepareSurfaceLine";
import { prepareTriangleLine } from "./prepareTriangleLine";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const DOWN: IAutoMovieVector3 = at(0, -1, 0);
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const TURNED: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({ x: 0.2, y: 0.4, z: -0.3, w: 1 });
const base = { id: "solid", material: "wood", transform: { position: at(0, 0, 0), rotation: STILL } };
const tilted = { ...base, transform: { position: at(0.3, 0.1, -0.2), rotation: TURNED } };
const CORNERS: readonly IAutoMovieVector3[] = [at(1, 0, 0), at(-1, 0, 0), at(0, 1, 0), at(0, -1, 0), at(0, 0, 1), at(0, 0, -1)];
const FACES: readonly number[] = [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5];
const octahedron = (closed: boolean = true): IAutoMovieRigSolid => ({
  ...tilted, kind: "mesh", positions: Float64Array.from(CORNERS.flatMap(({ x, y, z }) => [x, y, z])), indices: Uint32Array.from(FACES), closed,
});
const SOLIDS: Readonly<Record<string, IAutoMovieRigSolid>> = {
  ball: { ...tilted, kind: "sphere", radius: 0.8 },
  capsule: { ...tilted, kind: "capsule", radius: 0.5, halfLength: 0.6 },
  drum: { ...tilted, kind: "cylinder", radius: 0.7, halfLength: 0.6 },
  box: { ...tilted, kind: "box", halfExtents: at(0.7, 0.4, 0.9) },
  hull: { ...tilted, kind: "hull", points: [...CORNERS] },
  mesh: octahedron(),
};
/** Metres of a point outside the surface of a solid, read from what the solid states. */
const OUTSIDE: Readonly<Record<string, (point: IAutoMovieVector3) => number>> = {
  ball: (point) => AutoMovieGeometryVector3.length(point) - 0.8,
  capsule: ({ x, y, z }) => Math.sqrt(x * x + z * z + Math.max(0, Math.abs(y) - 0.6) ** 2) - 0.5,
  drum: ({ x, y, z }) => Math.max(Math.sqrt(x * x + z * z) - 0.7, Math.abs(y) - 0.6),
  box: ({ x, y, z }) => Math.max(Math.abs(x) - 0.7, Math.abs(y) - 0.4, Math.abs(z) - 0.9),
  hull: ({ x, y, z }) => (Math.abs(x) + Math.abs(y) + Math.abs(z) - 1) / Math.sqrt(3),
  mesh: ({ x, y, z }) => (Math.abs(x) + Math.abs(y) + Math.abs(z) - 1) / Math.sqrt(3),
};
const square = (size: number): IAutoMovieEnvironmentPlanPoint[] => [{ x: -size, z: -size }, { x: size, z: -size }, { x: size, z: size }, { x: -size, z: size }];
const ground = (rule: IAutoMovieHeightRule, holes: IAutoMovieEnvironmentPlanPoint[][] = []): IAutoMovieRigSolidGround =>
  ({ kind: "terrain", id: "ground", material: "soil", ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, boundary: square(3), holes } });
const RULES: Readonly<Record<string, IAutoMovieHeightRule>> = {
  level: { kind: "constant", value: 0 },
  slope: { kind: "plane", originHeight: 0.4, slopeX: 0.3, slopeZ: -0.2 },
  grid: {
    kind: "heightfield", originX: -3, originZ: -3, spacingX: 1.5, spacingZ: 1, columns: 5, rows: 7,
    samples: Array.from({ length: 35 }, (_, one) => ((one * 7) % 11) / 10),
  },
  relief: {
    kind: "graded", extent: { x: -4, z: -4, width: 8, depth: 8 }, tolerance: 0.01,
    relief: { kind: "noise", seed: "0123456789abcdef", originX: 0.3, originZ: 0.1, mean: 0.5, amplitude: 0.4, wavelength: 3, octaves: 2, roughness: 0.4 },
    beds: [{ polygon: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }], height: { kind: "plane", originHeight: 0.5, slopeX: 0, slopeZ: 0 }, margin: 0.2, cut: 1, fill: 0.7 }],
  },
};

function prepare(solid: IAutoMovieRigSolid): ISurfaceLineBody {
  const read = prepareSurfaceLine(solid);
  assert.ok(read.success, JSON.stringify(read));
  return read.value;
}
/** Starts around the middle, each with a direction that comes near it. */
function lines(count: number): readonly (readonly [from: IAutoMovieVector3, along: IAutoMovieVector3])[] {
  return Array.from({ length: count }, (_, one) => {
    const from: IAutoMovieVector3 = at(2.4 * Math.sin(one + 1), 2.5 + Math.cos(3 * one), 2.4 * Math.sin(2.3 * one));
    const goal: IAutoMovieVector3 = at(0.3 + 0.35 * Math.sin(5.1 * one), 0.1 + 0.2 * Math.cos(one), -0.2 + 0.35 * Math.sin(1.7 * one));
    return [from, AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(goal, from))] as const;
  });
}
const turned = ({ bend }: ISurfaceMeeting, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
  at(bend[0]! * x + bend[1]! * y + bend[2]! * z, bend[3]! * x + bend[4]! * y + bend[5]! * z, bend[6]! * x + bend[7]! * y + bend[8]! * z);
/** Compare the stated turn of the normal with that of the place beside it, unless an edge lies between. */
function checkBend(body: ISurfaceLineBody, from: IAutoMovieVector3, along: IAutoMovieVector3, name: string): number {
  const here: ISurfaceMeeting = meetSurfaceLine(body, from, along, 0)!;
  const step: number = 1e-6;
  let compared: number = 0;
  for (const aside of [at(step, 0, 0), at(0, 0, step), at(0, step, 0)]) {
    const there: ISurfaceMeeting | null = meetSurfaceLine(body, AutoMovieGeometryVector3.add(from, aside), along, 0);
    if (there === null) continue;
    const change: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(there.normal, here.normal);
    if (AutoMovieGeometryVector3.length(change) > 1e-3) continue;
    ++compared;
    assert.ok(AutoMovieGeometryVector3.distance(change, turned(here, AutoMovieGeometryVector3.subtract(there.point, here.point))) < 1e-3 * step + 20 * AutoMovieGeometryVector3.length(change) ** 2, `${name}: ${JSON.stringify([change, here])}`);
  }
  return compared;
}

describe("A line that meets a solid", () => {
  test("every kind is met first on its own surface, and its normal turns as it states", () => {
    for (const [name, solid] of Object.entries(SOLIDS)) {
      assert.ok(solid.kind !== "terrain");
      const body: ISurfaceLineBody = prepare(solid);
      const local = (point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(TURNED), AutoMovieGeometryVector3.subtract(point, solid.transform.position));
      let compared: number = 0;
      for (const [from, along] of lines(60)) {
        const met: ISurfaceMeeting | null = meetSurfaceLine(body, from, along, 0);
        assert.ok(met !== null, name);
        const far: (point: IAutoMovieVector3) => number = OUTSIDE[name]!;
        assert.ok(Math.abs(far(local(met.point))) < 1e-12, `${name}: ${far(local(met.point))}`);
        // Nothing on the way there lies inside.
        for (let share: number = 0; share < 1; share += 0.05) assert.ok(far(local(AutoMovieGeometryVector3.addScaled(from, along, share * met.distance))) > 0, name);
        assert.ok(Math.abs(AutoMovieGeometryVector3.length(met.normal) - 1) < 1e-12 && AutoMovieGeometryVector3.dot(met.normal, along) < 0, name);
        // The normal is the way in which the distance grows by its own length.
        assert.ok(Math.abs(far(local(AutoMovieGeometryVector3.addScaled(met.point, met.normal, 1e-4))) - 1e-4) < 1e-6, name);
        compared += checkBend(body, from, along, name);
      }
      assert.ok(compared > 60, `${name}: ${compared}`);
    }
  });

  test("a line that goes by meets nothing", () => {
    for (const [name, solid] of Object.entries(SOLIDS)) {
      const body: ISurfaceLineBody = prepare(solid);
      assert.equal(meetSurfaceLine(body, at(5, 5, 5), at(1, 0, 0), 0.02), null, name);
      assert.equal(meetSurfaceLine(body, at(0, 4, 0), at(0, 1, 0), 0.02), null, name);
    }
  });

  test("what has sunk in a little stands on the surface, and what lies deeper meets it from within", () => {
    const flat: ISurfaceLineBody = prepare({ ...base, kind: "box", halfExtents: at(1, 1, 1) });
    const up: IAutoMovieVector3 = at(0, 1, 0);
    assert.deepEqual(meetSurfaceLine(flat, at(0.2, 0.99, 0), DOWN, 0.02)!.normal, up);
    assert.ok(Math.abs(meetSurfaceLine(flat, at(0.2, 0.99, 0), DOWN, 0.02)!.distance + 0.01) < 1e-15);
    assert.equal(meetSurfaceLine(flat, at(0.2, 0.99, 0), up, 0.02), null);
    const deep: ISurfaceMeeting = meetSurfaceLine(flat, at(0.2, 0.5, 0), DOWN, 0.02)!;
    assert.deepEqual([deep.distance, deep.normal.y], [1.5, -1]);
    // A start just beyond a thin plate does not lie in it.
    const plate: ISurfaceLineBody = prepare({ ...base, kind: "box", halfExtents: at(1, 0.004, 1) });
    assert.equal(meetSurfaceLine(plate, at(0, -0.006, 0), DOWN, 0.02), null);
    // The triangles of the same box answer alike.
    const mesh: ISurfaceLineBody = prepare(octahedron());
    const [from, along] = lines(1)[0]!;
    const first: ISurfaceMeeting = meetSurfaceLine(mesh, from, along, 0)!;
    const sunk: ISurfaceMeeting = meetSurfaceLine(mesh, AutoMovieGeometryVector3.addScaled(first.point, along, 0.01), along, 0.02)!;
    assert.ok(Math.abs(sunk.distance + 0.01) < 1e-12 && AutoMovieGeometryVector3.distance(sunk.point, first.point) < 1e-12);
  });

  test("a mesh without a face is told, and one that is open is still met", () => {
    const empty = prepareSurfaceLine({ ...base, kind: "mesh", positions: new Float64Array(0), indices: new Uint32Array(0), closed: false });
    assert.ok(!empty.success && empty.value === null && empty.errors.length === 1);
    const line = prepareSurfaceLine({ ...base, kind: "hull", points: [at(0, 0, 0), at(1, 0, 0)] });
    assert.ok(!line.success && line.value === null && line.errors.length === 1);
    const [from, along] = lines(1)[0]!;
    assert.deepEqual(meetSurfaceLine(prepare(octahedron(false)), from, along, 0), meetSurfaceLine(prepare(octahedron()), from, along, 0));
  });
});

describe("The first crossing of a line", () => {
  test("it is the first of all crossings from outside, from inside and on the surface", () => {
    const bodies: readonly (readonly [name: string, body: ISurfaceLineBody])[] = [
      ...Object.entries(SOLIDS).map(([name, solid]) => [name, prepare(solid)] as const),
      ...Object.entries(RULES).map(([name, rule]) => [name, prepare(ground(rule))] as const),
    ];
    for (const [name, body] of bodies) {
      let met: number = 0;
      let left: number = 0;
      const check = (from: IAutoMovieVector3, along: IAutoMovieVector3): void => {
        const first = body.first(from, along);
        const all = body.crossings(from, along, 0);
        if (first === null) return assert.equal(all.length, 0, name);
        assert.ok(all.length > 0 && first.distance === all[0]!.distance, `${name}: ${first.distance}`);
        assert.deepEqual(first.normal, all[0]!.normal, name);
        ++met;
        if (AutoMovieGeometryVector3.dot(first.normal, along) > 0) ++left;
      };
      for (const [from, along] of lines(60)) {
        check(from, along);
        check(tilted.transform.position, along);
        const surface: ISurfaceMeeting | null = meetSurfaceLine(body, from, along, 0);
        if (surface === null) continue;
        check(surface.point, along);
        check(surface.point, AutoMovieGeometryVector3.scale(along, -1));
      }
      assert.ok(met >= 60, `${name}: ${met}`);
      // From inside a solid every line leaves it.
      if (name in SOLIDS) assert.ok(left >= 60, `${name}: ${left}`);
    }
  });

  test("a line through many layers works out the normal of its first triangle alone", () => {
    const [from, along] = [at(0.3, 1, 0.2), AutoMovieGeometryVector3.normalize(at(0.001, -1, 0.002))];
    for (const layers of [32, 64]) {
      let reads: number = 0;
      const corners: Float64Array = Float64Array.from(
        Array.from({ length: layers }, (_, one) => [-1, -one, -1, -1, -one, 1, 1, -one, 1, -1, -one, -1, 1, -one, 1, 1, -one, -1]).flat(),
      );
      const body: ISurfaceLineBody = prepareTriangleLine(new Proxy(corners, {
        get(target, key): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      }));
      reads = 0;
      const first = body.first(from, along)!;
      assert.ok(Math.abs(first.distance * along.y + 1) < 1e-12);
      // The nine numbers of one triangle.
      assert.equal(reads, 9);
      reads = 0;
      assert.equal(body.crossings(from, along, 0).length, layers);
      assert.equal(reads, 9 * layers);
    }
  });
});

describe("A line that meets a ground", () => {
  test("straight down it is met at the height of its rule, and no place outside of it is", () => {
    const hole: IAutoMovieEnvironmentPlanPoint[] = [{ x: 1, z: 1 }, { x: 2, z: 1 }, { x: 2, z: 2 }, { x: 1, z: 2 }];
    for (const [name, rule] of Object.entries(RULES)) {
      const body: ISurfaceLineBody = prepare(ground(rule, [hole]));
      const { height } = prepareGroundRule(rule);
      for (const [x, z] of [[0, 0], [-2.2, 1.3], [2.5, -2.9], [0.4, 2.6]] as const) {
        const met: ISurfaceMeeting = meetSurfaceLine(body, at(x, 5, z), DOWN, 0.02)!;
        assert.ok(Math.abs(met.point.y - height(x, z)) < 1e-14, name);
        // Sunk in, and deep under it.
        assert.ok(Math.abs(meetSurfaceLine(body, at(x, height(x, z) - 0.01, z), DOWN, 0.02)!.point.y - height(x, z)) < 1e-14, name);
        assert.equal(meetSurfaceLine(body, at(x, height(x, z) - 0.5, z), DOWN, 0.02), null, name);
      }
      assert.equal(meetSurfaceLine(body, at(1.5, 5, 1.5), DOWN, 0.02), null, name);
      assert.equal(meetSurfaceLine(body, at(3.5, 5, 0), DOWN, 0.02), null, name);
    }
  });

  test("a slanting line meets the rule itself, and nothing before", () => {
    for (const [name, rule] of Object.entries(RULES)) {
      const body: ISurfaceLineBody = prepare(ground(rule));
      const { height } = prepareGroundRule(rule);
      const over = ({ x, y, z }: IAutoMovieVector3): number => y - height(x, z);
      let compared: number = 0;
      for (const [from, along] of lines(40)) {
        const met: ISurfaceMeeting | null = meetSurfaceLine(body, from, along, 0);
        if (over(from) <= 0) continue;
        assert.ok(met !== null, name);
        assert.ok(Math.abs(over(met.point)) < 1e-11, `${name}: ${over(met.point)}`);
        // A dip of less than the drawing of a relief may hide between two of its triangles.
        const hidden: number = rule.kind === "graded" ? -4 * rule.tolerance : 0;
        for (let share: number = 0; share < 0.999; share += 0.01) assert.ok(over(AutoMovieGeometryVector3.addScaled(from, along, share * met.distance)) > hidden, name);
        compared += checkBend(body, from, along, name);
      }
      assert.ok(compared > 60, `${name}: ${compared}`);
    }
  });

  test("a line that is almost upright keeps its digits", () => {
    const body: ISurfaceLineBody = prepare(ground(RULES.slope!));
    const met: ISurfaceMeeting = meetSurfaceLine(body, at(1, 2, 1), AutoMovieGeometryVector3.normalize(at(1e-13, -1, 0)), 0)!;
    assert.ok(Math.abs(met.point.y - 0.5) < 1e-12);
  });
});
