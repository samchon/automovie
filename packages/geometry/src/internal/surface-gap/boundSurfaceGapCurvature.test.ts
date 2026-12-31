import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import type { ISurfaceGapCurvature } from "./ISurfaceGapCurvature";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { boundSurfaceGapCurvature } from "./boundSurfaceGapCurvature";
import { prepareSurfaceGap } from "./prepareSurfaceGap";

/** What the closed form of a solid says about the nearest place to a point. */
interface INearest {
  readonly type: ISurfaceGapCurvature["type"];
  readonly across: number;
  readonly along: number;
  readonly axis: IAutoMovieVector3 | null;
  readonly distance: number;
}

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const STILL: IAutoMovieRigidTransform = { position: at(0, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } };
const base = { id: "solid", material: "wood", transform: STILL };
const CUBE: IAutoMovieRigSolid = { ...base, kind: "box", halfExtents: at(1, 1, 1) };
const ROLLER: IAutoMovieRigSolid = { ...base, kind: "cylinder", radius: 0.5, halfLength: 1 };

function list(source: IAutoMovieRigSolid | ISurfaceGapPoints, from: IAutoMovieVector3, to: IAutoMovieVector3, beside?: number): readonly ISurfaceGapCurvature[] | null {
  const read = prepareSurfaceGap(source);
  assert.ok(read.success, JSON.stringify(read));
  return boundSurfaceGapCurvature(read.value, from, to, beside);
}
const near = (actual: number, expected: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const types = (spans: readonly ISurfaceGapCurvature[] | null): readonly string[] | undefined => spans?.map(({ type }) => type);

describe("boundSurfaceGapCurvature", () => {
  it("parts a way around an edge of a box at the planes through that edge", () => {
    // The way is over the top until x = 1, and beside the wall from y = 1 on.
    const spans = list(CUBE, at(0.5, 1.75, 0.2), at(1.75, 0.5, 0.2))!;
    assert.deepEqual(types(spans), ["face", "edge", "face"]);
    const [top, edge, wall] = [spans[0]!, spans[1]!, spans[2]!];
    for (const [span, from, to] of [[top, 0, 0.4], [edge, 0.4, 0.6], [wall, 0.6, 1]] as const) {
      for (const [actual, expected] of [[span.from, from], [span.to, to], [span.sure!.from, from], [span.sure!.to, to]] as const)
        near(actual, expected);
      assert.ok(span.from <= span.sure!.from && span.sure!.to <= span.to);
    }
    assert.deepEqual([top.across, top.along, top.axis, top.change], [0, 0, null, 0]);
    assert.deepEqual([edge.across, edge.along, edge.change], [Infinity, 0, 0]);
    near(Math.abs(edge.axis!.z), 1);
  });

  it("widens each border by what the centre can lie beside the way", () => {
    // Both coordinates change by 1.25 over the way, so 0.0125 are a hundredth of it.
    const [top, edge, wall] = list(CUBE, at(0.5, 1.75, 0.2), at(1.75, 0.5, 0.2), 0.0125)!;
    for (const [actual, expected] of [
      [top!.sure!.to, 0.39], [edge!.from, 0.39], [top!.to, 0.41], [edge!.sure!.from, 0.41],
      [edge!.sure!.to, 0.59], [wall!.from, 0.59], [edge!.to, 0.61], [wall!.sure!.from, 0.61],
    ] as const) near(actual, expected);
  });

  it("lists an edge that only a place beside the way can reach", () => {
    const pass = (beside: number): readonly ISurfaceGapCurvature[] => list(CUBE, at(-0.5, 1.5, 0.995), at(0.5, 1.5, 0.995), beside)!;
    assert.deepEqual(pass(0.004).map(({ type, sure }) => [type, sure === null]), [["face", false]]);
    assert.deepEqual(pass(0.006).map(({ type, sure }) => [type, sure === null]).sort(), [["edge", true], ["face", true]]);
  });

  it("gives round solids the curvature of their radius", () => {
    const [ball] = list({ ...base, kind: "sphere", radius: 0.25 }, at(-1, 1, 0), at(1, 1, 0))!;
    assert.deepEqual([ball!.type, ball!.from, ball!.to, ball!.sure, ball!.axis], ["corner", 0, 1, { from: 0, to: 1 }, null]);
    for (const k of [ball!.across, ball!.along]) assert.ok(k >= 4 && k < 4 + 1e-14);

    const pill = list({ ...base, kind: "capsule", radius: 0.25, halfLength: 1 }, at(1, 0, 0), at(1, 4, 0))!;
    assert.deepEqual(types(pill), ["edge", "corner"]);
    near(pill[0]!.to, 0.25);
    near(pill[1]!.from, 0.25);
    assert.ok(pill[0]!.across >= 4 && pill[0]!.across < 4 + 1e-14);
    assert.equal(pill[0]!.along, 0);
    near(Math.abs(pill[0]!.axis!.y), 1);
  });

  it("follows a way over the side, the rim and the cap of a cylinder", () => {
    // At y = 1 the centre passes the rim, 0.75 from the axis, and at x = 0.5 it comes over the cap.
    const around = list(ROLLER, at(1, 0.5, 0), at(0, 2.5, 0))!;
    assert.deepEqual(types(around), ["side", "rim", "face"]);
    near(around[0]!.to, 0.25);
    near(around[2]!.from, 0.5);
    assert.ok(around[0]!.across >= 2 && around[0]!.across < 2 + 1e-14);
    near(Math.abs(around[0]!.axis!.y), 1);
    // The nearest place of that way to the rim is 0.5 / sqrt(5) away from it.
    const rim = around[1]!;
    assert.equal(rim.across, Infinity);
    assert.ok(rim.along >= 2 && rim.along < 2 + 1e-12);
    const steepest = 2 / (0.5 / Math.sqrt(5));
    assert.ok(rim.change >= steepest * (1 - 1e-12) && rim.change <= steepest / 0.9 * (1 + 1e-12), `${rim.change}`);

    // Across the cap the way leaves the rim and comes to it again, where x^2 + 0.3^2 = 0.5^2.
    const across = list(ROLLER, at(-1, 2, 0.3), at(1, 2, 0.3))!;
    assert.deepEqual(types(across), ["rim", "face", "rim"]);
    for (const [actual, expected] of [[across[0]!.to, 0.3], [across[1]!.from, 0.3], [across[1]!.to, 0.7], [across[2]!.from, 0.7]] as const)
      near(actual, expected, 1e-11);
    // At its ends the normal leans farthest out, by sqrt(1.09) - 0.5 to the height 1.
    const out = Math.sqrt(1.09) - 0.5;
    near(across[0]!.along, 2 * out / Math.hypot(out, 1));
  });

  it("gives a flat disc its rim as an edge without a side", () => {
    const coin: ISurfaceGapPoints = { kind: "points", parts: [[at(0, 0, 0)]], radius: 0, disc: { axis: at(0, 1, 0), radius: 0.5 } };
    const spans = list(coin, at(0, 1, 0), at(2, 0, 0))!;
    assert.deepEqual(types(spans), ["face", "rim"]);
    near(spans[0]!.to, 0.25);
    assert.deepEqual([spans[1]!.across, spans[1]!.to], [Infinity, 1]);
    assert.ok(spans[1]!.along >= 2 && spans[1]!.along < 2 + 1e-12);
  });

  it("answers alike at sizes whose squares leave the range", () => {
    for (const exponent of [-300, 300]) {
      const size = powerOfTwo(exponent);
      const spot = (x: number, y: number, z: number): IAutoMovieVector3 => at(x * size, y * size, z * size);
      const box = list({ ...base, kind: "box", halfExtents: spot(1, 1, 1) }, spot(0.5, 1.75, 0.2), spot(1.75, 0.5, 0.2))!;
      assert.deepEqual(types(box), ["face", "edge", "face"]);
      near(box[1]!.from, 0.4);
      const roller = list({ ...base, kind: "cylinder", radius: 0.5 * size, halfLength: size }, spot(1, 0.5, 0), spot(0, 2.5, 0))!;
      assert.deepEqual(types(roller), ["side", "rim", "face"]);
      near(roller[2]!.from, 0.5);
      near(roller[0]!.across * size, 2);
    }
  });

  it("proves nothing where the centre can come to the solid, or for another kind of surface", () => {
    for (const solid of [CUBE, ROLLER]) {
      assert.equal(list(solid, at(0, 2, 0), at(0, 0.5, 0)), null);
      assert.equal(list(solid, at(0, 0.5, 0), at(0, 2, 0)), null);
      // Through both sides.
      assert.equal(list(solid, at(0.1, 2, 0), at(0.1, -2, 0)), null);
      assert.ok(list(solid, at(0, 1.2, 0), at(0.1, 1.2, 0), 0.19));
      assert.equal(list(solid, at(0, 1.2, 0), at(0.1, 1.2, 0), 0.21), null);
      assert.equal(list(solid, at(0, 2, 0), at(0.1, 2, 0), Infinity), null);
    }
    const points = { kind: "points", radius: 0.1, disc: null } as const;
    assert.equal(list({ ...points, parts: [[at(0, 0, 0)], [at(1, 0, 0)]] }, at(0, 1, 0), at(0.1, 1, 0)), null);
    const leaning = { axis: at(0, 1, 0), radius: 0.2 };
    assert.equal(list({ ...points, disc: leaning, parts: [[at(0, 0, 0), at(1, 1, 0)]] }, at(0, 3, 0), at(0.1, 3, 0)), null);
    assert.equal(list({
      ...base, kind: "mesh", closed: false,
      positions: Float64Array.of(0, 0, 0, 0, 0, 1, 1, 0, 0), indices: Uint32Array.of(0, 1, 2),
    }, at(0.1, 1, 0.1), at(0.2, 1, 0.1)), null);
  });

  it("holds for every place beside random ways around turned solids", () => {
    const { float } = createRandom("00000000000000d1");
    let draws = 0;
    const draw = (): number => float(draws++);
    const spot = (): IAutoMovieVector3 => at(2 * draw() - 1, 2 * draw() - 1, 2 * draw() - 1);
    const half = at(0.5, 0.3, 0.8);
    const eight = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => at(x * half.x, y * half.y, z * half.z))));
    let [proved, rims, borders] = [0, 0, 0];
    for (let round = 0; round < 60; ++round) {
      const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(spot())(360 * draw());
      const transform: IAutoMovieRigidTransform = { position: at(3, -2, 5), rotation };
      const carry = (point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.add(transform.position, AutoMovieGeometryQuaternion.rotateVector(rotation, point));
      const sources: readonly (readonly [IAutoMovieRigSolid | ISurfaceGapPoints, (point: IAutoMovieVector3) => INearest])[] = [
        [{ ...base, transform, kind: "box", halfExtents: half }, (point) => nearestOnBox(half, 0, point)],
        [{ kind: "points", parts: [eight.map(carry)], radius: 0.1, disc: null }, (point) => nearestOnBox(half, 0.1, point)],
        [{ ...base, transform, kind: "cylinder", radius: 0.4, halfLength: 0.6 }, (point) => nearestOnCylinder(0.4, 0.6, 0, point)],
        [{
          kind: "points", radius: 0.1, disc: { axis: AutoMovieGeometryQuaternion.rotateVector(rotation, at(0, 1, 0)), radius: 0.4 },
          parts: [[carry(at(0, -0.6, 0)), carry(at(0, 0.6, 0))]],
        }, (point) => nearestOnCylinder(0.4, 0.6, 0.1, point)],
      ];
      const [from, to] = [AutoMovieGeometryVector3.scale(spot(), 1.5), AutoMovieGeometryVector3.scale(spot(), 1.5)];
      const beside = round % 2 === 0 ? 0 : 0.02;
      for (const [source, nearest] of sources) {
        const spans = list(source, carry(from), carry(to), beside);
        const places = Array.from({ length: 201 }, (_, i) => {
          const away = spot();
          const point = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(from, 1 - i / 200), AutoMovieGeometryVector3.scale(to, i / 200)), AutoMovieGeometryVector3.scale(away, beside / AutoMovieGeometryVector3.length(away)));
          return { share: i / 200, point, read: nearest(point) };
        });
        if (spans === null) {
          // The nearest sampled place of a way that is refused lies within a step of the surface or in the widened room.
          const least = Math.min(...places.map(({ read }) => read.distance));
          assert.ok(least <= 3 * beside + AutoMovieGeometryVector3.distance(from, to) / 200, `${least}`);
          continue;
        }
        ++proved;
        for (const { share, read } of places) {
          assert.ok(read.distance > 0);
          const holding = spans.filter((span) => span.from <= share && share <= span.to && span.type === read.type &&
            read.across <= span.across && read.along <= span.along * (1 + 1e-12) &&
            (read.axis === null || Math.abs(AutoMovieGeometryVector3.dot(span.axis!, AutoMovieGeometryQuaternion.rotateVector(rotation, read.axis))) > 1 - 1e-9));
          assert.ok(holding.length > 0, `${read.type} at ${share} of ${JSON.stringify(spans)}`);
          for (const { sure, type } of spans)
            if (sure && sure.from < share && share < sure.to) assert.equal(type, read.type);
        }
        if (beside === 0)
          for (const [i, { read, point }] of places.entries()) {
            const last = places[i - 1];
            if (last?.read.type !== "rim" || read.type !== "rim") continue;
            const span = spans.find(({ type, from: first, to: end }) => type === "rim" && first <= last.share && i / 200 <= end);
            if (!span) continue;
            ++rims;
            assert.ok(Math.abs(read.along - last.read.along) <= span.change * AutoMovieGeometryVector3.distance(point, last.point) + 1e-9);
          }
        else borders += spans.filter(({ sure }) => sure === null).length;
      }
    }
    assert.ok(proved > 60 && rims > 100 && borders > 0, `${[proved, rims, borders]}`);
  });
});

/** The box in its own frame: each coordinate outside of its range leaves one direction less to the feature. */
function nearestOnBox(half: IAutoMovieVector3, radius: number, point: IAutoMovieVector3): INearest {
  const outside = (["x", "y", "z"] as const).map((k) => Math.max(0, Math.abs(point[k]) - half[k]));
  const distance = Math.hypot(...outside);
  const round = radius > 0 ? 1 / radius : Infinity;
  const count = outside.filter((length) => length > 0).length;
  if (count < 2) return { type: "face", across: 0, along: 0, axis: null, distance };
  if (count === 3) return { type: "corner", across: round, along: round, axis: null, distance };
  const [x, y, z] = outside.map((length) => (length === 0 ? 1 : 0));
  return { type: "edge", across: round, along: 0, axis: at(x!, y!, z!), distance };
}

/** The cylinder around the y axis, grown by a ball. */
function nearestOnCylinder(wide: number, half: number, radius: number, point: IAutoMovieVector3): INearest {
  const [out, up] = [Math.max(0, Math.hypot(point.x, point.z) - wide), Math.max(0, Math.abs(point.y) - half)];
  const distance = Math.hypot(out, up);
  if (out === 0) return { type: "face", across: 0, along: 0, axis: null, distance };
  if (up === 0) return { type: "side", across: 1 / (wide + radius), along: 0, axis: at(0, 1, 0), distance };
  const cosine = out / distance;
  return { type: "rim", across: radius > 0 ? 1 / radius : Infinity, along: cosine / (wide + radius * cosine), axis: null, distance };
}
