import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ILooseSite } from "./ILooseSite";
import { placeLooseSite } from "./placeLooseSite";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { rotation: { x: 0, y: 0, z: 0, w: 1 }, angular: NONE } as const;

describe("Placing a site on loose matter", (): void => {
  let state: number = 11;
  const draw = (size: number = 1): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  };
  const vector = (size: number = 1): IAutoMovieVector3 => ({ x: draw(size), y: draw(size), z: draw(size) });
  const list = (points: readonly IAutoMovieVector3[]): Float64Array => Float64Array.from(points.flatMap(({ x, y, z }) => [x, y, z]));
  const sheet = (rest: readonly IAutoMovieVector3[], weights: readonly number[] = rest.map(() => 1 / rest.length)): ILooseSite => ({
    points: Int32Array.from(rest, (_, index) => index), rest: list(rest), weights: Float64Array.from(weights), tangent: null, rotation: STILL.rotation,
  });
  /** A point of a cord between two others. */
  const cord = (rest: readonly IAutoMovieVector3[]): ILooseSite => ({ ...sheet(rest, [0, 1, 0]), tangent: Float64Array.of(-1, 0, 1) });
  const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, error: number): void => assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(a, b)) <= error, `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
  /** The turn from one attitude to another, degrees, about each world axis. */
  const turnOf = (from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieVector3 => {
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(to, { x: -from.x, y: -from.y, z: -from.z, w: from.w });
    return AutoMovieGeometryVector3.scale({ x, y, z }, (2 * Math.sign(w)) / AutoMovieGeometryQuaternion.DEG2RAD);
  };

  test("reads a pose alone on a sheet and a cord without asking for root speed", () => {
    const rest = [NONE, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
    const moved = list(rest.map(({ x, y }) => ({ x: 2 - y, y: 1 + x, z: 4 })));
    const root = {
      rotation: STILL.rotation,
      get angular(): never { throw new Error("No speed for this picture"); },
    };
    for (const site of [sheet(rest), cord(rest)]) {
      const full = placeLooseSite(site, moved, new Float64Array(moved.length), STILL);
      assert.ok(full);
      let reads = 0;
      const counted = { ...site, get weights() { ++reads; return site.weights; } };
      assert.deepEqual(placeLooseSite(counted, moved, null, root), { at: full.at });
      assert.equal(reads, 1, "Only position uses the weights without velocities.");
      reads = 0;
      assert.deepEqual(placeLooseSite(counted, moved, new Float64Array(moved.length), STILL), full);
      assert.equal(reads, 2, "The moving site also reads its linear velocity.");
      assert.equal(placeLooseSite(site, new Float64Array(moved.length), null, root), null);
    }
  });

  test("matter that moves as a rigid piece gives its turn and its speeds, flat or not, of any size", (): void => {
    for (let number: number = 0; number < 300; ++number) {
      const size: number = [0.001, 1, 200][number % 3]!;
      const rest: readonly IAutoMovieVector3[] = Array.from({ length: 5 }, () => ({ ...vector(size), ...(number % 2 ? { z: 0 } : {}) }));
      const [turn, spin, move, speed] = [AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(1.8)), vector(400), vector(3 * size), vector(5 * size)];
      const arms: readonly IAutoMovieVector3[] = rest.map((one) => AutoMovieGeometryQuaternion.rotateVector(turn, one));
      const found = placeLooseSite(
        sheet(rest, [0.4, 0.3, 0.2, 0.1, 0]), list(arms.map((arm) => AutoMovieGeometryVector3.add(arm, move))),
        list(arms.map((arm) => AutoMovieGeometryVector3.add(speed, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(spin, arm), AutoMovieGeometryQuaternion.DEG2RAD)))), STILL,
      );
      assert.ok(found);
      const arm: IAutoMovieVector3 = arms.reduce((sum, one, index) => AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.scale(one, [0.4, 0.3, 0.2, 0.1, 0][index]!)), NONE);
      near(found.at.position, AutoMovieGeometryVector3.add(move, arm), 1e-13 * size * 10);
      near(turnOf(turn, found.at.rotation), NONE, 1e-10);
      near(found.velocity.linear, AutoMovieGeometryVector3.add(speed, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(spin, arm), AutoMovieGeometryQuaternion.DEG2RAD)), 1e-12 * size * 10);
      near(found.velocity.angular, spin, 1e-7);
    }
  });

  test("the attitude of a site at rest turns with the matter and changes no speed", (): void => {
    for (let number: number = 0; number < 100; ++number) {
      const own: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(1.8));
      const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(1.8));
      const rest: readonly IAutoMovieVector3[] = Array.from({ length: 3 }, () => vector());
      const places: Float64Array = list(rest.map((one) => AutoMovieGeometryQuaternion.rotateVector(turn, one)));
      const speeds: Float64Array = list(rest.map(() => vector()));
      for (const site of [sheet(rest), cord(rest)]) {
        const [plain, turned] = [site, { ...site, rotation: own }].map((one) => placeLooseSite(one, places, speeds, STILL));
        assert.ok(plain && turned);
        near(turnOf(AutoMovieGeometryQuaternion.multiply(plain.at.rotation, own), turned.at.rotation), NONE, 1e-9);
        assert.deepEqual([turned.at.position, turned.velocity], [plain.at.position, plain.velocity]);
      }
    }
  });

  test("matter that bends has the speeds that its places show", (): void => {
    const h: number = 1e-5;
    for (let number: number = 0; number < 200; ++number) {
      const rest: readonly IAutoMovieVector3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
      const [turn, waves] = [vector(2), rest.map(() => [vector(0.3), vector(2)] as const)];
      const at = (second: number) => {
        const spun: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(turn, 1 + second));
        return rest.map((one, index) => AutoMovieGeometryVector3.add(AutoMovieGeometryQuaternion.rotateVector(spun, one), AutoMovieGeometryVector3.scale(waves[index]![0], Math.sin(waves[index]![1].x * second + waves[index]![1].y))));
      };
      const speeds = (second: number): Float64Array => list(at(second + h).map((one, index) => AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(one, at(second - h)[index]!), 1 / (2 * h))));
      const [before, now, after] = [-h, 0, h].map((second) => placeLooseSite(sheet(rest), list(at(second)), speeds(second), STILL));
      assert.ok(before && now && after);
      near(now.velocity.linear, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(after.at.position, before.at.position), 1 / (2 * h)), 1e-8);
      near(now.velocity.angular, AutoMovieGeometryVector3.scale(turnOf(before.at.rotation, after.at.rotation), 1 / (2 * h)), 1e-4);
    }
  });

  test("matter without an extent and matter in one line have no attitude", (): void => {
    const row: readonly IAutoMovieVector3[] = [0, 1, 2].map((x) => ({ x, y: 0, z: 0 }));
    const flat: readonly IAutoMovieVector3[] = [NONE, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
    const speeds: Float64Array = new Float64Array(9);
    assert.equal(placeLooseSite(sheet(row), list(row), speeds, STILL), null);
    assert.equal(placeLooseSite(sheet(flat), new Float64Array(9), speeds, STILL), null);
    assert.equal(placeLooseSite(sheet(flat), list(row), speeds, STILL), null);
    assert.ok(placeLooseSite(sheet(flat), list(flat), speeds, STILL));
  });

  test("a tremor of a straight cord hardly turns what hangs on it", (): void => {
    const rest: readonly IAutoMovieVector3[] = [-0.02, 0, 0.02].map((x) => ({ x, y: 0, z: 0 }));
    for (let number: number = 0; number < 200; ++number) {
      const places: readonly IAutoMovieVector3[] = rest.map((one) => AutoMovieGeometryVector3.add(one, { x: 0, y: draw(1e-5), z: draw(1e-5) }));
      const found = placeLooseSite(cord(rest), list(places), new Float64Array(9), STILL);
      assert.ok(found);
      near(turnOf(STILL.rotation, found.at.rotation), NONE, 0.1);
    }
  });

  test("a cord turns what hangs on it to its direction and not about it", (): void => {
    for (let number: number = 0; number < 200; ++number) {
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(vector());
      const rest: readonly IAutoMovieVector3[] = [-0.5, 0, 0.5].map((along) => AutoMovieGeometryVector3.scale(way, along));
      const [root, goal] = [AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(1.8)), AutoMovieGeometryVector3.normalize(vector())];
      const found = placeLooseSite(cord(rest), list([-0.3, 0, 0.3].map((along) => AutoMovieGeometryVector3.add({ x: 1, y: 2, z: 3 }, AutoMovieGeometryVector3.scale(goal, along)))), new Float64Array(9), { rotation: root, angular: NONE });
      assert.ok(found);
      near(found.at.position, { x: 1, y: 2, z: 3 }, 1e-14);
      near(AutoMovieGeometryQuaternion.rotateVector(found.at.rotation, way), goal, 1e-9);
      // The least turn has its axis square to both directions.
      const turn: IAutoMovieVector3 = turnOf(root, found.at.rotation);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(turn, goal)) < 1e-7 && Math.abs(AutoMovieGeometryVector3.dot(turn, AutoMovieGeometryQuaternion.rotateVector(root, way))) < 1e-7);
    }
  });

  test("a cord on a turning body has the speeds that its places show", (): void => {
    const h: number = 1e-5;
    const rest: readonly IAutoMovieVector3[] = [-0.5, 0, 0.5].map((x) => ({ x, y: 0, z: 0 }));
    for (let number: number = 0; number < 200; ++number) {
      const [axis, spin] = [vector(1), vector(90)];
      const [begin, move] = [rest.map((one) => AutoMovieGeometryVector3.add(one, vector(0.3))), rest.map(() => vector(2))];
      const at = (second: number) => placeLooseSite(
        cord(rest), list(begin.map((one, index) => AutoMovieGeometryVector3.addScaled(one, move[index]!, second))), list(move),
        { rotation: AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(spin, second * AutoMovieGeometryQuaternion.DEG2RAD)), AutoMovieGeometryQuaternion.fromAxisAngleVector(axis)), angular: spin },
      );
      const [before, now, after] = [-h, 0, h].map(at);
      assert.ok(before && now && after);
      near(now.velocity.linear, move[1]!, 1e-14);
      const found: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(turnOf(before.at.rotation, after.at.rotation), 1 / (2 * h));
      // A cord that points nearly straight back turns fast, and the difference of two places errs with the third power of that speed.
      near(now.velocity.angular, found, 1e-2 * (1 + AutoMovieGeometryVector3.length(found) * 1e-3));
    }
  });

  test("a cord that points straight back has no least turn", (): void => {
    const rest: readonly IAutoMovieVector3[] = [-1, 0, 1].map((x) => ({ x, y: 0, z: 0 }));
    const speeds: Float64Array = new Float64Array(9);
    assert.equal(placeLooseSite(cord(rest), list([...rest].reverse()), speeds, STILL), null);
    assert.equal(placeLooseSite(cord(rest), new Float64Array(9), speeds, STILL), null);
  });
});
