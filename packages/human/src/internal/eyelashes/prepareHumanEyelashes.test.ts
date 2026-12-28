import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanLidBoundaries } from "../eye-rig/prepareHumanLidBoundaries";
import { HUMAN_LASH_LAW } from "./HUMAN_LASH_LAW";
import type { IHumanLashCards } from "./IHumanLashCards";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashOutcome } from "./IHumanLashOutcome";
import type { IHumanLashProfile } from "./IHumanLashProfile";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import type { IHumanLashSkin } from "./IHumanLashSkin";
import { coverHumanLashes } from "./coverHumanLashes";
import { prepareHumanEyelashes } from "./prepareHumanEyelashes";
import { prepareHumanLashCardMesh } from "./prepareHumanLashCardMesh";
import { prepareHumanLashMesh } from "./prepareHumanLashMesh";
import { taperHumanLash } from "./taperHumanLash";

type Side = "left" | "right";
type IPair = IAutoMovieHumanAppearance["lashPair"];
type IEditableSkin = { -readonly [K in keyof IHumanLashSkin]: IHumanLashSkin[K] };

/** Two analytic eyes in the rest skin frame: +X front, +Y up, +Z the right. */
interface IEyes {
  readonly skin: IEditableSkin;
  /** Rest positions, metres. */
  readonly rest: number[];
  /** Loop angle of each vertex; the upper lid has a positive sine. */
  readonly theta: Float64Array;
  readonly centres: Readonly<Record<Side, AutoMovieVector3Tuple>>;
}

/** Vertices round each loop; a multiple of four puts a vertex at each canthus. */
const LOOP: number = 48;

/** Half the fissure's angular width seen from the globe centre, radians. */
const WIDTH: number = 0.8;

/** Half the fissure's angular height seen from the globe centre, radians. */
const HEIGHT: number = 0.3;

/** Radius of the lid's outer surface about the globe centre, metres. */
const OUTER: number = 0.0145;

/** Full depth of the margin from its front edge to its back one, metres. */
const DEPTH: number = 0.002;

/** Margin depth: full over the middle of each lid, fading to a tenth at the canthi. */
function depth(theta: number): number {
  return DEPTH * Math.min(1, Math.max(0.1, 1.25 * Math.abs(AutoMovieGeometryMath.sin(theta))));
}

/**
 * Seven loops per eye on spheres about the globe centre: the back edge of the
 * margin on the lining, the margin strip, its front edge, then four rings of
 * lid skin.
 *
 * @param blind A side whose vertices all belong to the trunk.
 */
function eyes(blind?: Side): IEyes {
  const owners: string[] = [
    "trunk",
    "eye.pocket", "eyelid.right",
    "eye.pocket.mirror", "eyelid.left",
  ];
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  const angles: number[] = [];
  const centres: Record<Side, AutoMovieVector3Tuple> = { left: [0, 0, -0.032], right: [0, 0, 0.032] };
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "right" ? 1 : -1;
    const lining: number = side === "right" ? 1 : 3;
    const [cx, cy, cz]: AutoMovieVector3Tuple = centres[side];
    const start: number = positions.length / 3;
    for (let ring: number = 0; ring < 7; ++ring) {
      const widen: number = Math.max(0, ring - 2);
      for (let i: number = 0; i < LOOP; ++i) {
        const theta: number = (2 * Math.PI * i) / LOOP;
        const radius: number = OUTER - (depth(theta) * Math.max(0, 2 - ring)) / 2;
        const alpha: number = (WIDTH + 0.1 * widen) * AutoMovieGeometryMath.cos(theta);
        const beta: number = (HEIGHT + 0.25 * widen) * AutoMovieGeometryMath.sin(theta);
        positions.push(
          cx + radius * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.cos(alpha),
          cy + radius * AutoMovieGeometryMath.sin(beta),
          cz + sign * radius * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.sin(alpha),
        );
        coordinates.push(side === blind || ring > 1 ? 0 : lining + ring, 0, 0);
        angles.push(theta);
        if (ring === 6) continue;
        const a: number = start + ring * LOOP + i;
        const b: number = start + ring * LOOP + ((i + 1) % LOOP);
        indices.push(a, b, b + LOOP, a, b + LOOP, a + LOOP);
      }
    }
  }
  return {
    skin: {
      revision: "eyes",
      bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
      coordinates: Float64Array.from(coordinates),
      stationSpans: new Float64Array(2 * owners.length),
      owners,
      restBones: (["left", "right"] as const).map((side: Side): IAutoMovieResolvedBone => {
        const [x, y, z]: AutoMovieVector3Tuple = centres[side];
        const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
        return { bone: `${side}Eye`, worldPosition: { x, y, z }, localRotation: identity, worldRotation: identity };
      }),
    },
    rest: positions,
    theta: Float64Array.from(angles),
    centres,
  };
}

function pair(left: number, right: number, color: IPair["left"]["color"] = "black"): IPair {
  return { left: { color, length: left }, right: { color, length: right } };
}

function roots(set: IHumanLashSet): IHumanLashRoot[] {
  return [...set.rows[0].roots, ...set.rows[1].roots];
}

function point(values: ArrayLike<number>, index: number): AutoMovieVector3Tuple {
  return [values[3 * index]!, values[3 * index + 1]!, values[3 * index + 2]!];
}

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** The points of one shaft, root first. */
function shaft(set: IHumanLashSet, shafts: IHumanLashShafts, lash: number): AutoMovieVector3Tuple[] {
  return Array.from({ length: set.segments + 1 }, (_: unknown, k: number): AutoMovieVector3Tuple =>
    point(shafts.points, lash * (set.segments + 1) + k));
}

/** Turn `p` about the lateral axis through `centre` by `angle`; positive raises the front. */
function turn(p: AutoMovieVector3Tuple, centre: AutoMovieVector3Tuple, angle: number): AutoMovieVector3Tuple {
  const x: number = p[0] - centre[0];
  const y: number = p[1] - centre[1];
  return [
    centre[0] + x * AutoMovieGeometryMath.cos(angle) - y * AutoMovieGeometryMath.sin(angle),
    centre[1] + x * AutoMovieGeometryMath.sin(angle) + y * AutoMovieGeometryMath.cos(angle),
    p[2],
  ];
}

/** Turn each upper-lid column, the vertices of one loop angle, by its own angle. */
function roll(fixture: IEyes, angle: (theta: number) => number): number[] {
  const posed: number[] = fixture.rest.slice();
  for (let v: number = 0; v < fixture.theta.length; ++v) {
    const theta: number = fixture.theta[v]!;
    if (!(AutoMovieGeometryMath.sin(theta) > 1e-9)) continue;
    const p: AutoMovieVector3Tuple = point(posed, v);
    const turned: AutoMovieVector3Tuple = turn(p, fixture.centres[p[2] > 0 ? "right" : "left"], angle(theta));
    posed.splice(3 * v, 3, ...turned);
  }
  return posed;
}

test("each side's length fixes its own longest lash, and zero removes that side alone", (): void => {
  const { skin, rest }: IEyes = eyes();
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const read: (pair?: IPair) => IHumanLashOutcome = prepareHumanEyelashes(skin, profile);
  const both: IHumanLashOutcome = read(pair(12, 15));
  assert.ok(both.success);
  assert.deepEqual(both.value.map((set: IHumanLashSet): Side => set.side), ["left", "right"]);
  for (const set of both.value) {
    const [upper, lower]: number[][] = set.rows.map((row: IHumanLashRow): number[] =>
      row.roots.map((root: IHumanLashRoot): number => root.length));
    assert.ok(nclose(Math.max(...upper!), set.length / 1000, 1e-15));
    assert.ok(Math.min(...upper!, ...lower!) > 0);
    // Below, the law's lengths are 57 percent of those above.
    const mean = (lengths: number[]): number => lengths.reduce((a: number, b: number): number => a + b) / lengths.length;
    assert.ok(nclose(mean(lower!) / mean(upper!), HUMAN_LASH_LAW.lower.length, 0.05));
    const shafts: IHumanLashShafts = set.sample(rest);
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const way: AutoMovieVector3Tuple[] = shaft(set, shafts, lash);
      const length: number = way.slice(1).reduce((sum: number, p: AutoMovieVector3Tuple, k: number): number =>
        sum + distance(p, way[k]!), 0);
      assert.ok(nclose(length, root.length, 1e-15), `${set.side} ${lash}`);
    });
  }
  const right: IHumanLashSet = both.value[1]!;
  const only: IHumanLashOutcome = read(pair(0, 15));
  assert.ok(only.success);
  assert.equal(only.value.length, 1);
  assert.equal(only.value[0], right);
  assert.deepEqual({ ...profile }, { margins: 1, rows: 4, sets: 2 });
  assert.deepEqual(read(pair(0, 0)), { success: true, value: [] });
  assert.deepEqual(read(), { success: true, value: [] });
});

test("a number and a curl of one's own change both rows by the law's ratios", (): void => {
  const { skin }: IEyes = eyes();
  const usual: IPair = pair(10, 10);
  const own: IPair = { ...usual, right: { ...usual.right, perMm: 2 * HUMAN_LASH_LAW.upper.perMm, curlDeg: 10 } };
  const [, few]: IHumanLashSet[] = prepareHumanEyelashes(skin)(usual).value;
  const [, many]: IHumanLashSet[] = prepareHumanEyelashes(skin)(own).value;
  for (const row of [0, 1] as const) {
    assert.ok(Math.abs(many!.rows[row].roots.length - 2 * few!.rows[row].roots.length) <= 1);
    assert.equal(many!.rows[row].roots.length, Math.round(2000 * many!.rows[row].span * HUMAN_LASH_LAW[many!.rows[row].row].perMm));
  }
  const refused: IHumanLashOutcome = prepareHumanEyelashes(skin)({ ...usual, left: { ...usual.left, perMm: 0, curlDeg: 181 } });
  assert.ok(!refused.success);
  assert.equal(refused.value.length, 2);
  assert.deepEqual(refused.diagnostics.map(({ path }): string => path), ["$input.lashPair.left.perMm", "$input.lashPair.left.curlDeg"]);
});

test.each([2, 4])("reuses the drawn lid and joint for %i length edits without a fallback search", (count) => {
  const { skin } = eyes();
  const coordinates = Float64Array.from(skin.coordinates);
  const stationSpans = Float64Array.from(skin.stationSpans);
  // Only the left lid has a complete authored ring. The other side
  // must still be recoverable from the pocket edge on first demand.
  stationSpans[9] = LOOP;
  for (let i = 0; i < LOOP; ++i)
    coordinates[3 * (LOOP + i) + 1] = ((i + LOOP / 2) % LOOP) / LOOP;
  const rest = { ...skin, coordinates, stationSpans };
  let fallback = 0;
  let joints = 0;
  const boundaries = prepareHumanLidBoundaries(rest);
  const read = prepareHumanEyelashes({
    ...rest,
    restBones: skin.restBones.map((bone) => ({
      ...bone, get bone() {
        ++joints;
        return bone.bone;
      },
    })),
  }, undefined, undefined, () => {
    ++fallback;
    return boundaries();
  });
  const noLashes = read(pair(0, 0));
  assert.deepEqual(noLashes, { success: true, value: [] });
  assert.deepEqual([fallback, joints], [0, 0]);
  const check = (left: number, right: number) => {
    const actual = read(pair(left, right));
    const expected = prepareHumanEyelashes(rest)(pair(left, right));
    assert.equal(actual.success, true);
    assert.deepEqual(actual.value.map(roots), expected.value.map(roots));
    assert.equal(actual.value.length, Number(left > 0) + Number(right > 0));
  };
  for (let i = 0; i < count; ++i) check(9 + i % 2, 0);
  const drawn = { fallback, joints };
  check(0, 10);
  check(9, 11);
  assert.deepEqual({ drawn, fallback, joints }, { drawn: { fallback: 0, joints: 1 }, fallback: 1, joints: 2 });
});

test("all lash rows share one search over the remote skin and retain the same anchors", (): void => {
  const { skin }: IEyes = eyes();
  const edges = prepareHumanLidBoundaries(skin);
  const plain: IHumanLashOutcome = prepareHumanEyelashes(skin)(pair(10, 10));
  assert.ok(plain.success);
  const rows = (result: IHumanLashOutcome) => result.value.map((set) => set.rows.map(({ roots }) => roots));
  for (const faces of [64, 128]) {
    const positions: number[] = Array.from(skin.bodyMesh.positions);
    const indices: number[] = Array.from(skin.bodyMesh.indices!);
    const first: number = positions.length / 3;
    for (let i: number = 0; i < faces; ++i) {
      const v: number = first + 3 * i;
      const y: number = -0.5 - i * 0.002;
      positions.push(0, y, 0, 0, y - 0.001, 0, 0.001, y, 0);
      indices.push(v, v + 1, v + 2);
    }
    let reads: number = 0;
    const last: number = indices.length - 1;
    const end: number = indices[last]!;
    Object.defineProperty(indices, last, { get(): number { ++reads; return end; } });
    const coordinates: Float64Array = new Float64Array(positions.length);
    coordinates.set(skin.coordinates);
    const draw = prepareHumanEyelashes({
      ...skin, coordinates, bodyMesh: { ...skin.bodyMesh, positions, indices },
    }, undefined, undefined, edges);
    assert.deepEqual(draw(pair(0, 0)).value, []);
    assert.equal(reads, 0);
    assert.deepEqual(rows(draw(pair(10, 10))), rows(plain));
    assert.equal(reads, 1);
    assert.deepEqual(rows(draw(pair(10, 10, "brown"))), rows(plain));
    assert.equal(reads, 1);
  }
});

test("each lid carries its own lashes on its skin, which curl away from the fissure and fan to the canthi", (): void => {
  const { skin, rest }: IEyes = eyes();
  const outcome: IHumanLashOutcome = prepareHumanEyelashes(skin)(pair(10, 10));
  assert.ok(outcome.success);
  for (const set of outcome.value) {
    const lateral: number = set.side === "right" ? 1 : -1;
    const shafts: IHumanLashShafts = set.sample(rest);
    let lash: number = 0;
    for (const row of set.rows) {
      const away: number = row.row === "upper" ? 1 : -1;
      assert.equal(row.roots.length, Math.round(1000 * row.span * HUMAN_LASH_LAW[row.row].perMm));
      const leans: number[] = [];
      let unconstrainedShafts: number = 0;
      let constrainedSegments: number = 0;
      let constrainedTangentChecks: number = 0;
      row.roots.forEach((root: IHumanLashRoot, order: number): void => {
        assert.equal(root.order, order);
        const way: AutoMovieVector3Tuple[] = shaft(set, shafts, lash++);
        const [on]: AutoMovieVector3Tuple[] = way;
        const corners: AutoMovieVector3Tuple[] = root.corners.map((vertex: number): AutoMovieVector3Tuple => point(rest, vertex));
        assert.ok(nclose(root.weights[0] + root.weights[1] + root.weights[2], 1, 1e-12));
        assert.ok(root.weights.every((weight: number): boolean => weight >= 0));
        for (let k: number = 0; k < 3; ++k)
          assert.ok(nclose(on![k]!, corners.reduce((sum: number, corner: AutoMovieVector3Tuple, c: number): number =>
            sum + root.weights[c]! * corner[k]!, 0), 1e-15));
        assert.ok(away * on![1] > 0, `${set.side} ${row.row} ${order}`);
        // Every piece goes out from the ball at or above the clearance cone (0.62) with exact
        // segment length. Unconstrained segments grow evenly in rise angle; constrained ones lie
        // directly on the clearance cone and preserve the unprojected tangent direction.
        const segLen: number = root.length / set.segments;
        const outLen: number = distance(on!, row.eye);
        const out: AutoMovieVector3Tuple = [
          (on![0] - row.eye[0]) / outLen,
          (on![1] - row.eye[1]) / outLen,
          (on![2] - row.eye[2]) / outLen,
        ];
        const segs: AutoMovieVector3Tuple[] = way.slice(1).map((p: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple => [
          p[0] - way[k]![0],
          p[1] - way[k]![1],
          p[2] - way[k]![2],
        ]);
        const shares: number[] = segs.map((seg: AutoMovieVector3Tuple, k: number): number => {
          const len: number = AutoMovieGeometryMath.hypot(seg[0], seg[1], seg[2]);
          assert.ok(nclose(len, segLen, 1e-9), `${set.side} ${row.row} ${order} seg ${k}`);
          return (seg[0] * out[0] + seg[1] * out[1] + seg[2] * out[2]) / len;
        });
        assert.ok(shares.every((share: number): boolean => share >= 0.62 - 1e-9), `${set.side} ${row.row} ${order}`);
        const rises: number[] = segs.map((seg: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.atan2(away * seg[1], seg[0]));
        const free: boolean[] = shares.map((share: number): boolean => share > 0.62 + 1e-9);
        let expectedStep: number | undefined;
        for (let k: number = 1; k < rises.length; ++k) {
          if (!free[k] || !free[k - 1]) continue;
          const diff: number = rises[k]! - rises[k - 1]!;
          assert.ok(diff > 0, `${set.side} ${row.row} ${order} rise ${k}: ${diff}`);
          if (expectedStep === undefined) expectedStep = diff;
          else assert.ok(nclose(diff, expectedStep, 1e-9), `${set.side} ${row.row} ${order} uniform ${k}`);
        }
        // When the first two segments are free, their rise and lateral fan determine the exact
        // unprojected direction of every subsequent segment so constrained tangents are verified
        // independently of the cone projection implementation.
        const canPredict: boolean = free[0] === true && free[1] === true;
        const aside0: number = canPredict ? lateral * segs[0]![2] / AutoMovieGeometryMath.hypot(segs[0]![0], segs[0]![1]) : 0;
        const aside1: number = canPredict ? lateral * segs[1]![2] / AutoMovieGeometryMath.hypot(segs[1]![0], segs[1]![1]) : 0;
        for (let k: number = 0; k < shares.length; ++k) {
          if (free[k]) continue;
          ++constrainedSegments;
          assert.ok(nclose(shares[k]!, 0.62, 1e-9), `${set.side} ${row.row} ${order} cone ${k}: ${shares[k]}`);
          const seg: AutoMovieVector3Tuple = segs[k]!;
          const dotOut: number = seg[0] * out[0] + seg[1] * out[1] + seg[2] * out[2];
          const tanX: number = seg[0] - dotOut * out[0];
          const tanY: number = seg[1] - dotOut * out[1];
          const tanZ: number = seg[2] - dotOut * out[2];
          const tanLen: number = AutoMovieGeometryMath.hypot(tanX, tanY, tanZ);
          assert.ok(nclose(tanLen / segLen, Math.sqrt(1 - 0.62 * 0.62), 1e-9), `${set.side} ${row.row} ${order} tanLen ${k}`);
          if (canPredict && k >= 2) {
            const aPred: number = rises[0]! + k * (rises[1]! - rises[0]!);
            const asidePred: number = aside0 + k * (aside1 - aside0);
            const stepPred: number = segLen / AutoMovieGeometryMath.hypot(1, asidePred);
            const wx: number = stepPred * AutoMovieGeometryMath.cos(aPred);
            const wy: number = stepPred * away * AutoMovieGeometryMath.sin(aPred);
            const wz: number = stepPred * lateral * asidePred;
            const wDot: number = wx * out[0] + wy * out[1] + wz * out[2];
            assert.ok(wDot / segLen <= 0.62 + 1e-9, `${set.side} ${row.row} ${order} expected clamp ${k}`);
            const ptx: number = wx - wDot * out[0];
            const pty: number = wy - wDot * out[1];
            const ptz: number = wz - wDot * out[2];
            const ptLen: number = AutoMovieGeometryMath.hypot(ptx, pty, ptz);
            const align: number = (tanX * ptx + tanY * pty + tanZ * ptz) / (tanLen * ptLen);
            assert.ok(nclose(align, 1, 1e-9), `${set.side} ${row.row} ${order} tanDir ${k}: ${align}`);
            ++constrainedTangentChecks;
          }
        }
        if (free.every(Boolean)) ++unconstrainedShafts;
        leans.push(lateral * (way.at(-1)![2] - on![2]) / root.length);
      });
      assert.ok(unconstrainedShafts > 0, `${set.side} ${row.row} has unconstrained lashes`);
      if (row.row === "upper") {
        assert.ok(constrainedSegments > 0, `${set.side} ${row.row} exercises clearance cone`);
        assert.ok(constrainedTangentChecks > 0, `${set.side} ${row.row} verifies projected tangents`);
      }
      const tenth: number = Math.floor(leans.length / 10);
      assert.ok(leans.slice(0, tenth).every((lean: number): boolean => lean < 0));
      assert.ok(leans.slice(-tenth).every((lean: number): boolean => lean > 0));
      const first: AutoMovieVector3Tuple = shaft(set, shafts, lash - row.roots.length)[0]!;
      const last: AutoMovieVector3Tuple = shaft(set, shafts, lash - 1)[0]!;
      assert.ok(Math.abs(first[2]) < Math.abs(last[2]), "the medial canthus is nearer the midline");
    }
  }
});

test("another person's seed lays other lashes at the same density", (): void => {
  const read: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(eyes().skin);
  const [first]: readonly IHumanLashSet[] = read(pair(10, 0)).value;
  const [second]: readonly IHumanLashSet[] = read(pair(10, 0), 7).value;
  assert.equal(second!.count, first!.count);
  assert.notDeepEqual(roots(second!)[0]!.path, roots(first!)[0]!.path);
  assert.deepEqual(roots(read(pair(10, 0)).value[0]!)[0]!.path, roots(first!)[0]!.path);
  // Another skin lays other lashes too, unless the seed is stated.
  const other: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes({ ...eyes().skin, revision: "another" });
  assert.notDeepEqual(roots(other(pair(10, 0)).value[0]!)[0]!.path, roots(first!)[0]!.path);
  assert.deepEqual(roots(other(pair(10, 0), 7).value[0]!)[0]!.path, roots(second!)[0]!.path);
});

test("a lid shorter than its lash-free ends is refused by row", (): void => {
  const refused: IHumanLashOutcome = prepareHumanEyelashes(
    eyes().skin, undefined, { ...HUMAN_LASH_LAW, medialExclusion: 0.05 },
  )(pair(10, 0));
  assert.deepEqual(refused, {
    success: false,
    value: [],
    diagnostics: (["upper", "lower"] as const).map((row: "upper" | "lower"): IHumanLashDiagnostic => ({
      side: "left", row, path: `$skin.eyelid.left.${row}`, vertex: null,
      reason: "the lid margin is shorter than its lash-free ends",
    })),
  });
});

test("lashes that no pitch clears of the skin before them are drawn and named", (): void => {
  const { skin, centres }: IEyes = eyes();
  // A fold hangs 2.5 mm before the middle of the left lids, and every lash leaves the ball by 0.62 of its way.
  const FOLD: number = 0.017;
  const [cx, cy, cz]: AutoMovieVector3Tuple = centres.left;
  const positions: number[] = Array.from(skin.bodyMesh.positions);
  const indices: number[] = Array.from(skin.bodyMesh.indices!);
  const start: number = positions.length / 3;
  const [rows, columns]: readonly [number, number] = [36, 14];
  for (let i: number = 0; i <= rows; ++i)
    for (let j: number = 0; j <= columns; ++j) {
      const [beta, alpha]: readonly [number, number] = [-0.6 + 0.05 * i, -0.35 + 0.05 * j];
      positions.push(
        cx + FOLD * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.cos(alpha),
        cy + FOLD * AutoMovieGeometryMath.sin(beta),
        cz + FOLD * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.sin(alpha),
      );
      if (i === rows || j === columns) continue;
      const a: number = start + i * (columns + 1) + j;
      indices.push(a, a + 1, a + columns + 2, a, a + columns + 2, a + columns + 1);
    }
  const outcome: IHumanLashOutcome = prepareHumanEyelashes({
    ...skin, bodyMesh: { ...skin.bodyMesh, positions, indices },
    coordinates: Float64Array.from({ length: positions.length }, (_: unknown, k: number): number => skin.coordinates[k] ?? 0),
  })(pair(6, 6));
  assert.ok(!outcome.success);
  const [left, right]: IHumanLashSet[] = outcome.value;
  const [upper, lower]: IHumanLashSet["rows"] = left!.rows;
  assert.ok(upper.piercing.length > 0);
  assert.deepEqual([lower, ...right!.rows].map((row: IHumanLashRow): number => row.piercing.length), [0, 0, 0]);
  assert.deepEqual(outcome.diagnostics, [{
    side: "left", row: "upper", path: "$skin.eyelid.left.upper", vertex: upper.roots[upper.piercing[0]!]!.corners[0],
    reason: `${upper.piercing.length} of ${upper.roots.length} lashes pierce the skin before them`,
  }]);
  for (const { order, seat, path } of upper.roots) {
    const tip: AutoMovieVector3Tuple = [0, 1, 2].map((k: number): number => seat[k]! + path[path.length - 3 + k]!) as AutoMovieVector3Tuple;
    // The fold is flat between its points, so it lies up to 0.02 mm nearer.
    if (upper.piercing.includes(order)) assert.ok(distance(tip, centres.left) > FOLD - 2e-5, `${order}`);
    else if (Math.abs(seat[2] - cz) < 0.002) assert.ok(distance(tip, centres.left) <= FOLD, `${order}`);
  }
});

test("faults are located per side, in order, and a length outside grows as the nearest inside", (): void => {
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const outside: IHumanLashOutcome = prepareHumanEyelashes(eyes().skin, profile)(pair(-1, 15.5));
  assert.ok(!outside.success);
  assert.deepEqual(outside.value.map(({ side, length }: IHumanLashSet): [Side, number] => [side, length]), [["right", 15]]);
  assert.deepEqual(outside.diagnostics, (["left", "right"] as const).map((side: Side, i: number): IHumanLashDiagnostic => ({
    side, row: null, path: `$input.lashPair.${side}.length`, vertex: null,
    reason: `the longest lash is a length from 0 to 15 mm, and ${15 * i} mm is drawn`,
  })));
  assert.deepEqual({ ...profile }, { margins: 1, rows: 2, sets: 1 });

  const oneEyed: IHumanLashOutcome = prepareHumanEyelashes(eyes("right").skin)(pair(10, 10));
  assert.ok(!oneEyed.success);
  assert.deepEqual(oneEyed.value.map((set: IHumanLashSet): Side => set.side), ["left"]);
  assert.deepEqual(oneEyed.diagnostics, [
    { side: "right", row: null, path: "$skin.eyelid.right", vertex: null, reason: "the eye has no lid margins" },
  ]);
  const { skin }: IEyes = eyes();
  assert.deepEqual(prepareHumanEyelashes({ ...skin, restBones: skin.restBones.slice(0, 1) })(pair(0, 10)), {
    success: false, value: [],
    diagnostics: [{ side: "right", row: null, path: "$skin.eyelid.right", vertex: null, reason: "the eye has no joint" }],
  });
});

test("a pocket cut straight from the skin grows whole rows on both lids", (): void => {
  const { skin, rest }: IEyes = eyes();
  // The strip belongs to the skin, so the rim is where the pocket's own loop meets it.
  const coordinates: Float64Array = Float64Array.from(skin.coordinates, (owner: number): number =>
    owner === 2 || owner === 4 ? 0 : owner);
  const outcome: IHumanLashOutcome = prepareHumanEyelashes({
    ...skin, coordinates, owners: ["head.mass", "eye.pocket", "eyelid.right", "eye.pocket.mirror", "eyelid.left"],
  })(pair(10, 10));
  assert.ok(outcome.success);
  assert.equal(outcome.value.length, 2);
  for (const set of outcome.value) {
    const shafts: IHumanLashShafts = set.sample(rest);
    for (const { row, roots: grown, span } of set.rows)
      assert.equal(grown.length, Math.round(1000 * span * HUMAN_LASH_LAW[row].perMm));
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const [on]: AutoMovieVector3Tuple[] = shaft(set, shafts, lash);
      assert.ok(root.row === "upper" ? on![1] > 0 : on![1] < 0);
    });
  }
});

test("a dye reuses its side's rows, a length re-places its side alone, and a stale skin is refused", (): void => {
  const fixture: IEyes = eyes();
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const read: (pair?: IPair) => IHumanLashOutcome = prepareHumanEyelashes(fixture.skin, profile);
  const black: IHumanLashSet[] = read(pair(12, 12)).value;
  const dyed: IHumanLashSet[] = read({
    left: { color: "red", length: 12 }, right: { color: "black", length: 12 },
  }).value;
  assert.notEqual(dyed[0], black[0]);
  assert.equal(dyed[0]!.color, "red");
  assert.equal(dyed[0]!.rows, black[0]!.rows);
  assert.equal(dyed[1], black[1]);
  assert.deepEqual({ ...profile }, { margins: 1, rows: 4, sets: 3 });
  const longer: IHumanLashSet[] = read({
    left: { color: "red", length: 13 }, right: { color: "black", length: 12 },
  }).value;
  assert.notEqual(longer[0]!.rows, black[0]!.rows);
  assert.equal(longer[1], black[1]);
  assert.deepEqual({ ...profile }, { margins: 1, rows: 6, sets: 4 });

  const set: IHumanLashSet = longer[0]!;
  assert.throws((): IHumanLashShafts => set.sample(fixture.rest.slice(3)), /generation it was bound to/u);
  assert.throws((): IHumanLashShafts => set.sample(fixture.rest, { points: new Float64Array(3) }), RangeError);
  fixture.skin.revision = "edited";
  assert.throws((): IHumanLashOutcome => read(pair(12, 12)), /Stale lash skin generation/u);
});

test("posed lashes replay bitwise and keep their shape in every pose", (): void => {
  const fixture: IEyes = eyes();
  const first: IHumanLashSet[] = prepareHumanEyelashes(fixture.skin)(pair(10, 14)).value;
  const second: IHumanLashSet[] = prepareHumanEyelashes(fixture.skin)(pair(10, 14)).value;
  const posed: number[] = roll(fixture, (theta: number): number => -HEIGHT * AutoMovieGeometryMath.sin(theta));
  first.forEach((set: IHumanLashSet, index: number): void => {
    const still: IHumanLashShafts = set.sample(fixture.rest);
    // Replay is exact by contract: same skin, same streams, same arithmetic.
    assert.deepEqual(Array.from(second[index]!.sample(fixture.rest).points), Array.from(still.points));
    const carried: IHumanLashShafts = set.sample(posed);
    roots(set).forEach((_: IHumanLashRoot, lash: number): void => {
      const [before, after]: AutoMovieVector3Tuple[][] = [shaft(set, still, lash), shaft(set, carried, lash)];
      for (let a: number = 0; a < before!.length; ++a)
        for (let b: number = 0; b < a; ++b)
          assert.ok(nclose(distance(after![a]!, after![b]!), distance(before![a]!, before![b]!), 1e-12));
    });
  });
});

test("a lash on a triangle that a pose folds away keeps its shape", (): void => {
  const { skin, rest }: IEyes = eyes();
  const set: IHumanLashSet = prepareHumanEyelashes(skin)(pair(10, 10)).value[0]!;
  const still: IHumanLashShafts = set.sample(rest);
  const [a, b, c]: IHumanLashRoot["corners"] = roots(set)[0]!.corners;
  const posed: number[] = Array.from(rest);
  for (const vertex of [b, c]) for (let k: number = 0; k < 3; ++k) posed[3 * vertex + k] = rest[3 * a + k]!;
  const shafts: IHumanLashShafts = set.sample(posed);
  roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
    const line: AutoMovieVector3Tuple[] = shaft(set, shafts, lash);
    if (lash === 0) assert.ok(distance(line[0]!, point(rest, a)) <= 1e-12);
    assert.ok(nclose(distance(line.at(-1)!, line[0]!), distance(root.path.slice(-3) as unknown as AutoMovieVector3Tuple, [0, 0, 0]), 1e-12));
    if (!root.corners.some((vertex: number): boolean => vertex === b || vertex === c))
      assert.deepEqual(line, shaft(set, still, lash));
  });
});

test("closing lids carry their own lashes, which turn down with the lid", (): void => {
  const fixture: IEyes = eyes();
  const sets: IHumanLashSet[] = prepareHumanEyelashes(fixture.skin)(pair(12, 12)).value;
  const still: IHumanLashShafts[] = sets.map((set: IHumanLashSet): IHumanLashShafts => set.sample(fixture.rest));
  // A blink turns each upper column by its share of the lid's height; the lower lid stays.
  let previous: number = Infinity;
  for (const weight of [0, 0.5, 1]) {
    const posed: number[] = roll(fixture, (theta: number): number => -weight * HEIGHT * AutoMovieGeometryMath.sin(theta));
    let height: number = 0;
    sets.forEach((set: IHumanLashSet, index: number): void => {
      const shafts: IHumanLashShafts = set.sample(posed);
      const rings: number = set.segments + 1;
      const upper: number = set.rows[0].roots.length;
      assert.deepEqual(
        Array.from(shafts.points.subarray(3 * rings * upper)),
        Array.from(still[index]!.points.subarray(3 * rings * upper)),
      );
      for (let lash: number = 0; lash < upper; ++lash) {
        height += shafts.points[3 * (rings * lash + set.segments) + 1]!;
        // The shaft keeps its place to the ray from the middle of the eye through its root.
        const lean = (points: ArrayLike<number>): number => {
          const base: AutoMovieVector3Tuple = point(points, rings * lash);
          const end: AutoMovieVector3Tuple = point(points, rings * lash + set.segments);
          const radial: AutoMovieVector3Tuple = [
            base[0] - fixture.centres[set.side][0],
            base[1] - fixture.centres[set.side][1],
            base[2] - fixture.centres[set.side][2],
          ];
          const radius: number = AutoMovieGeometryMath.hypot(radial[0], radial[1], radial[2]) || 1;
          return (radial[0] * (end[0] - base[0]) + radial[1] * (end[1] - base[1]) + radial[2] * (end[2] - base[2])) / radius;
        };
        assert.ok(nclose(lean(shafts.points), lean(still[index]!.points), 1e-12), `${set.side} ${lash} ${weight}`);
      }
    });
    assert.ok(height < previous, `upper tips fall as the lids close: ${weight}`);
    previous = height;
  }
});

test("tube and ribbon buffers wrap each posed shaft at its tapered radius", (): void => {
  const { skin, rest }: IEyes = eyes();
  const set: IHumanLashSet = prepareHumanEyelashes(skin)(pair(10, 10)).value[1]!;
  const shafts: IHumanLashShafts = set.sample(rest);
  const rings: number = set.segments + 1;
  // Float32 corners within 6 cm of the origin round by at most 2 nm per axis.
  const slop: number = 1e-8;
  for (const [representation, corners] of [["tube", 5], ["ribbon", 2]] as const) {
    const mesh: IHumanLashMesh = prepareHumanLashMesh(set, representation);
    mesh.write(shafts);
    assert.equal(mesh.positions.length / 3, set.count * rings * corners);
    for (let t: number = 0; t < mesh.indices.length; t += 3) {
      const p: AutoMovieVector3Tuple = point(mesh.positions, mesh.indices[t]!);
      const u: AutoMovieVector3Tuple = point(mesh.positions, mesh.indices[t + 1]!);
      const w: AutoMovieVector3Tuple = point(mesh.positions, mesh.indices[t + 2]!);
      const e: AutoMovieVector3Tuple = [u[0] - p[0], u[1] - p[1], u[2] - p[2]];
      const f: AutoMovieVector3Tuple = [w[0] - p[0], w[1] - p[1], w[2] - p[2]];
      assert.ok(AutoMovieGeometryMath.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) > 0);
    }
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const radii: number[] = [];
      for (let k: number = 0; k < rings; ++k) {
        const centre: AutoMovieVector3Tuple = point(shafts.points, rings * lash + k);
        const offsets: number[] = [];
        for (let j: number = 0; j < corners; ++j) {
          const vertex: number = (rings * lash + k) * corners + j;
          const corner: AutoMovieVector3Tuple = point(mesh.positions, vertex);
          const normal: AutoMovieVector3Tuple = point(mesh.normals, vertex);
          const offset: number = distance(corner, centre);
          offsets.push(offset);
          assert.ok(nclose(AutoMovieGeometryMath.hypot(...normal), 1, 1e-6));
          if (representation === "tube")
            for (let axis: number = 0; axis < 3; ++axis)
              assert.ok(nclose((corner[axis]! - centre[axis]!) / offset, normal[axis]!, (2 * slop) / offset));
        }
        assert.ok(offsets.every((offset: number): boolean => nclose(offset, offsets[0]!, slop)));
        radii.push(offsets[0]!);
      }
      assert.ok(nclose(radii[0]!, root.radius, slop));
      assert.ok(nclose(radii.at(-1)!, 0.035 * root.radius, slop));
      assert.ok(radii.every((radius: number, k: number): boolean => k === 0 || radius <= radii[k - 1]! + slop));
    });
    assert.throws((): void => mesh.write({ points: new Float64Array(3) }), RangeError);
  }
});

test("each lash has two crossed strips at its own root, which bend with it and show its width from the front and the side", (): void => {
  const { skin, rest }: IEyes = eyes();
  for (const set of prepareHumanEyelashes(skin)(pair(10, 6)).value) {
    const cards: IHumanLashCards = coverHumanLashes(set, rest);
    const { rails, uvs, indices }: IHumanLashCards = cards;
    const points: number = rails.segments + 1;
    // Two edges of two strips to a lash.
    assert.equal(rails.count, 4 * set.count);
    assert.equal(uvs.length, 2 * points * rails.count);
    const mesh: IHumanLashMesh = prepareHumanLashCardMesh(cards);
    mesh.write(rails.sample(rest));
    const shafts: Float64Array = set.sample(rest).points;
    const edges: Float64Array = rails.sample(rest).points;
    let gap: number = 0;
    let diameters: number = 0;
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const read = (edge: number, k: number): AutoMovieVector3Tuple => point(edges, points * (4 * lash + edge) + k);
      const middle = (strip: number, k: number): AutoMovieVector3Tuple => {
        const [a, b]: AutoMovieVector3Tuple[] = [read(2 * strip, k), read(2 * strip + 1, k)];
        return [(a![0] + b![0]) / 2, (a![1] + b![1]) / 2, (a![2] + b![2]) / 2];
      };
      // Both strips leave the lid at the root of the lash and end at its tip.
      for (const strip of [0, 1]) {
        assert.ok(distance(middle(strip, 0), point(shafts, (set.segments + 1) * lash)) <= 1e-12);
        assert.ok(distance(middle(strip, points - 1), point(shafts, (set.segments + 1) * lash + set.segments)) <= 1e-12);
      }
      // They stand at a right angle to each other.
      for (let k: number = 0; k < points; ++k) {
        const [a, b, c, d]: AutoMovieVector3Tuple[] = [0, 1, 2, 3].map((edge: number) => read(edge, k));
        const slope: number = [0, 1, 2].reduce((sum: number, axis: number): number =>
          sum + (b![axis]! - a![axis]!) * (d![axis]! - c![axis]!), 0);
        assert.ok(Math.abs(slope) <= 1e-6 * distance(a!, b!) * distance(c!, d!));
      }
      // The points between two stations stay within a quarter of a lash's width of the strip on average.
      let far: number = 0;
      for (let k: number = 0; k <= set.segments; ++k) {
        const at: AutoMovieVector3Tuple = point(shafts, (set.segments + 1) * lash + k);
        let near: number = Infinity;
        for (let piece: number = 1; piece < points; ++piece)
          near = Math.min(near, apart(at, middle(0, piece - 1), middle(0, piece)));
        far = Math.max(far, near);
      }
      gap += far;
      diameters += 2 * root.radius;
    });
    assert.ok(gap <= diameters / 4, `${gap / diameters}`);
    const faces: AutoMovieVector3Tuple[] = [];
    let area: number = 0;
    let texture: number = 0;
    for (let t: number = 0; t < indices.length; t += 3) {
      const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((k: number) => point(mesh.positions, indices[t + k]!));
      const e: number[] = b!.map((value: number, k: number): number => value - a![k]!);
      const f: number[] = c!.map((value: number, k: number): number => value - a![k]!);
      const face: AutoMovieVector3Tuple =
        [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
      const size: number = AutoMovieGeometryMath.hypot(...face);
      assert.ok(size > 0);
      faces.push([face[0] / size, face[1] / size, face[2] / size]);
      area += size / 2;
      const [p, q, r]: number[][] = [0, 1, 2].map((k: number) => [uvs[2 * indices[t + k]!]!, uvs[2 * indices[t + k]! + 1]!]);
      texture += Math.abs((q![0]! - p![0]!) * (r![1]! - p![1]!) - (q![1]! - p![1]!) * (r![0]! - p![0]!)) / 2;
      // A vertex is lit from the side its faces look to.
      for (let k: number = 0; k < 3; ++k) {
        const normal: AutoMovieVector3Tuple = point(mesh.normals, indices[t + k]!);
        assert.ok(normal[0] * faces.at(-1)![0] + normal[1] * faces.at(-1)![1] + normal[2] * faces.at(-1)![2] > 0);
      }
    }
    // Neighbouring pieces of one strip turn by the lashes' own bend at most.
    const pieces: number = 2 * rails.segments;
    faces.forEach((face: AutoMovieVector3Tuple, t: number): void => {
      if (t % 2 === 1 || t % pieces + 2 >= pieces) return;
      const next: AutoMovieVector3Tuple = faces[t + 2]!;
      assert.ok(face[0] * next[0] + face[1] * next[1] + face[2] * next[2] > AutoMovieGeometryMath.cos(HUMAN_LASH_LAW.upper.curl / 2));
    });
    // Either strip shows the whole profile of the shafts, from one picture.
    const { shade, width, height } = cards.draw(null);
    let covered: number = 0;
    for (let at: number = 3; at < shade.length; at += 4) covered += shade[at]! / 255 / width / height;
    let hair: number = 0;
    for (const root of roots(set))
      for (let k: number = 0; k < set.segments; ++k)
        hair += root.radius * root.length / set.segments *
          (taperHumanLash(k / set.segments) + taperHumanLash((k + 1) / set.segments));
    const share: number = covered / texture * area / hair;
    assert.ok(share > 0.9 && share < 1.1, `${share}`);
    // A mixture dyes whole lashes in the same picture.
    const mixed: ReturnType<IHumanLashCards["draw"]> = cards.draw({ share: 0.5, pigment: [0.1, 0.1, 0.1], white: [1, 1, 1], dye: null });
    const tones: Set<number> = new Set();
    for (let at: number = 0; at < mixed.shade.length; at += 4) {
      assert.equal(mixed.shade[at + 3], shade[at + 3]);
      if (mixed.shade[at + 3]! > 250) tones.add(mixed.shade[at]!);
    }
    assert.ok(tones.has(255) && Math.min(...tones) < 100);
    assert.throws((): void => mesh.write({ points: new Float64Array(3) }), RangeError);
    assert.throws((): unknown => rails.sample(rest.slice(3)), /generation/u);
    assert.throws((): unknown => rails.sample(rest, { points: new Float64Array(3) }), RangeError);
  }
});

/** Way from a point to a straight piece, metres. */
function apart(p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  const way: number[] = b.map((value: number, axis: number): number => value - a[axis]!);
  const span: number = way.reduce((sum: number, value: number): number => sum + value * value, 0);
  const along: number = way.reduce((sum: number, value: number, axis: number): number =>
    sum + value * (p[axis]! - a[axis]!), 0) / span;
  const t: number = Math.max(0, Math.min(1, along));
  return distance(p, [a[0] + t * way[0]!, a[1] + t * way[1]!, a[2] + t * way[2]!]);
}
