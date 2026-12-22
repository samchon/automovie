import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { HUMAN_LASH_LAW } from "./HUMAN_LASH_LAW";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashOutcome } from "./IHumanLashOutcome";
import type { IHumanLashProfile } from "./IHumanLashProfile";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import type { IHumanLashSkin } from "./IHumanLashSkin";
import { prepareHumanEyelashes } from "./prepareHumanEyelashes";
import { prepareHumanLashMesh } from "./prepareHumanLashMesh";
import { readHumanLashFrame } from "./readHumanLashFrame";

type Side = "left" | "right";
type IPair = IAutoMovieHumanAppearance["lashPair"];
type IEditableSkin = { -readonly [K in keyof IHumanLashSkin]: IHumanLashSkin[K] };

/** Two analytic eyes in the rest skin frame: +X front, +Y up, +Z the right. */
interface IEyes {
  readonly skin: IEditableSkin;
  /** Rest positions, metres. */
  readonly rest: number[];
  /** Each eye's ciliary loop in angle order, from its lateral canthus. */
  readonly ciliary: Readonly<Record<Side, readonly number[]>>;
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

/** Full depth of the margin from the ciliary line to its posterior edge, metres. */
const DEPTH: number = 0.002;

/** Margin depth: full over the middle of each lid, fading to a tenth at the canthi. */
function depth(theta: number): number {
  return DEPTH * Math.min(1, Math.max(0.1, 1.25 * Math.abs(Math.sin(theta))));
}

/**
 * Seven loops per eye on spheres about the globe centre: the posterior lid
 * margin on the lining, the margin strip, the ciliary line, then four rings
 * of lid skin. Neighbouring loops are joined by quads split so that each
 * posterior edge and each ciliary edge borders one strip triangle.
 */
function eyes(options: { readonly port?: boolean; readonly rightEye?: boolean } = {}): IEyes {
  const owners: string[] = [
    "trunk",
    "eye.pocket", humanEyelidPortBand("eye.pocket"),
    "eye.pocket.mirror", humanEyelidPortBand("eye.pocket.mirror"),
  ];
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  const angles: number[] = [];
  const ciliary: Record<Side, number[]> = { left: [], right: [] };
  const centres: Record<Side, AutoMovieVector3Tuple> = { left: [0, 0, -0.032], right: [0, 0, 0.032] };
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "right" ? 1 : -1;
    const lining: number = side === "right" ? 1 : 3;
    const [cx, cy, cz]: AutoMovieVector3Tuple = centres[side];
    const starts: number[] = [];
    for (let ring: number = 0; ring < 7; ++ring) {
      starts.push(positions.length / 3);
      const widen: number = Math.max(0, ring - 2);
      for (let i: number = 0; i < LOOP; ++i) {
        const theta: number = (2 * Math.PI * i) / LOOP;
        const radius: number = OUTER - (depth(theta) * Math.max(0, 2 - ring)) / 2;
        const alpha: number = (WIDTH + 0.1 * widen) * Math.cos(theta);
        const beta: number = (HEIGHT + 0.25 * widen) * Math.sin(theta);
        positions.push(
          cx + radius * Math.cos(beta) * Math.cos(alpha),
          cy + radius * Math.sin(beta),
          cz + sign * radius * Math.cos(beta) * Math.sin(alpha),
        );
        const owner: number = ring === 0 ? lining : ring === 1 && options.port !== false ? lining + 1 : 0;
        coordinates.push(owner, 0, 0);
        angles.push(theta);
      }
    }
    for (let ring: number = 0; ring + 1 < 7; ++ring)
      for (let i: number = 0; i < LOOP; ++i) {
        const a: number = starts[ring]! + i;
        const b: number = starts[ring]! + ((i + 1) % LOOP);
        const c: number = starts[ring + 1]! + ((i + 1) % LOOP);
        const d: number = starts[ring + 1]! + i;
        indices.push(a, b, c, a, c, d);
      }
    ciliary[side] = Array.from({ length: LOOP }, (_: unknown, i: number): number => starts[2]! + i);
  }
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const restBones: IAutoMovieResolvedBone[] = (["left", "right"] as const)
    .filter((side: Side): boolean => side === "left" || options.rightEye !== false)
    .map((side: Side): IAutoMovieResolvedBone => ({
      bone: side === "left" ? "leftEye" : "rightEye",
      worldPosition: { x: centres[side][0], y: centres[side][1], z: centres[side][2] },
      localRotation: identity,
      worldRotation: identity,
    }));
  return {
    skin: {
      revision: "eyes",
      bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
      coordinates: Float64Array.from(coordinates),
      owners,
      restBones,
    },
    rest: positions,
    ciliary,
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
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Polyline length of one shaft. */
function travel(set: IHumanLashSet, shafts: IHumanLashShafts, lash: number): number {
  const base: number = lash * (set.segments + 1);
  let length: number = 0;
  for (let k: number = 0; k < set.segments; ++k)
    length += distance(point(shafts.points, base + k), point(shafts.points, base + k + 1));
  return length;
}

/** Turn `p` about the lateral axis through `centre` by `angle`; positive raises the front. */
function turn(p: AutoMovieVector3Tuple, centre: AutoMovieVector3Tuple, angle: number): AutoMovieVector3Tuple {
  const x: number = p[0] - centre[0];
  const y: number = p[1] - centre[1];
  return [
    centre[0] + x * Math.cos(angle) - y * Math.sin(angle),
    centre[1] + x * Math.sin(angle) + y * Math.cos(angle),
    p[2],
  ];
}

/** Turn each upper-lid column, the vertices of one loop angle, by its own angle. */
function roll(fixture: IEyes, angle: (theta: number) => number): number[] {
  const posed: number[] = fixture.rest.slice();
  for (let v: number = 0; v < fixture.theta.length; ++v) {
    const theta: number = fixture.theta[v]!;
    if (!(Math.sin(theta) > 1e-9)) continue;
    const p: AutoMovieVector3Tuple = point(posed, v);
    const turned: AutoMovieVector3Tuple = turn(p, fixture.centres[p[2] > 0 ? "right" : "left"], angle(theta));
    posed.splice(3 * v, 3, ...turned);
  }
  return posed;
}

test("each side's length fixes its own longest lashes, and zero removes that side alone", (): void => {
  const { skin, rest }: IEyes = eyes();
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const read: (pair?: IPair) => IHumanLashOutcome = prepareHumanEyelashes(skin, profile);
  const both: IHumanLashOutcome = read(pair(12, 15));
  assert.ok(both.success);
  assert.deepEqual(both.value.map((set: IHumanLashSet): Side => set.side), ["left", "right"]);
  for (const set of both.value) {
    const longest: number = set.length / 1000;
    const [upper, lower]: readonly [IHumanLashRow, IHumanLashRow] = set.rows;
    for (const [row, ratio] of [
      [upper, HUMAN_LASH_LAW.upper.lengthRatio],
      [lower, HUMAN_LASH_LAW.lower.lengthRatio],
    ] as const) {
      const lengths: number[] = row.roots.map((root: IHumanLashRoot): number => root.length);
      assert.ok(nclose(Math.max(...lengths), longest * ratio, 1e-15));
      assert.ok(lengths.every((length: number): boolean => length > 0 && length <= longest * ratio));
    }
    // Arc pieces approach the centreline from inside; a quarter-radian piece keeps 99.7 percent.
    const shafts: IHumanLashShafts = set.sample(rest);
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const length: number = travel(set, shafts, lash);
      assert.ok(length <= root.length * (1 + 1e-12) && length >= root.length * 0.995, `${set.side} ${lash}`);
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

test("roots run medial to lateral on the ciliary line between the canthal exclusions", (): void => {
  const { skin, rest, ciliary, centres }: IEyes = eyes();
  const outcome: IHumanLashOutcome = prepareHumanEyelashes(skin)(pair(10, 10));
  assert.ok(outcome.success);
  for (const set of outcome.value) {
    const loop: readonly number[] = ciliary[set.side];
    const centre: AutoMovieVector3Tuple = centres[set.side];
    const shafts: IHumanLashShafts = set.sample(rest);
    let lash: number = 0;
    for (const row of set.rows) {
      const law: IHumanLashLaw.IRow = HUMAN_LASH_LAW[row.row];
      // The margin is 0.4 mm deep beyond 9.2 degrees, about 1.2 mm, of each canthus.
      assert.ok(nclose(row.span[0], law.medialExclusion, 1e-15));
      assert.ok(nclose(row.span[1], row.margin - law.lateralExclusion, 1e-15));
      row.roots.forEach((root: IHumanLashRoot, order: number): void => {
        assert.equal(root.order, order);
        assert.ok(root.arc >= row.span[0] && root.arc <= row.span[1]);
        if (order > 0) assert.ok(root.arc > row.roots[order - 1]!.arc);
        const at: number = loop.indexOf(root.edge[1]);
        assert.ok(at >= 0);
        assert.ok([loop[(at + 1) % LOOP], loop[(at + LOOP - 1) % LOOP]].includes(root.edge[2]));
        const start: AutoMovieVector3Tuple = point(rest, root.edge[1]);
        const end: AutoMovieVector3Tuple = point(rest, root.edge[2]);
        const on: AutoMovieVector3Tuple = [
          start[0] + root.weight * (end[0] - start[0]),
          start[1] + root.weight * (end[1] - start[1]),
          start[2] + root.weight * (end[2] - start[2]),
        ];
        assert.ok(distance(point(shafts.points, lash * (set.segments + 1)), on) <= 1e-15);
        // A lash leaves its lid outwards; an upper one turns up and a lower one down.
        const g: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash);
        const a: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash + 1);
        assert.ok(g[0] * (on[0] - centre[0]) + g[1] * (on[1] - centre[1]) + g[2] * (on[2] - centre[2]) > 0);
        assert.ok(row.row === "upper" ? a[1] > 0 : a[1] < 0);
        ++lash;
      });
      const first: AutoMovieVector3Tuple = point(rest, row.roots[0]!.edge[1]);
      const last: AutoMovieVector3Tuple = point(rest, row.roots.at(-1)!.edge[1]);
      assert.ok(Math.abs(first[2]) < Math.abs(last[2]), "the medial canthus is nearer the midline");
      // Kikuchi et al. counted the lashes on the central 2 mm of each lid.
      const u: number = (row.margin / 2 - row.span[0]) / (row.span[1] - row.span[0]);
      const counted: number =
        law.density * 0.002 * (law.cornerDensity + (1 - law.cornerDensity) * Math.sin(Math.PI * u));
      assert.ok(Math.abs(row.central - counted) <= 2, `${set.side} ${row.row}: ${row.central} of ${counted}`);
    }
  }
});

test("the lash-bearing span keeps to margin at least as deep as the law's least shelf", (): void => {
  const fixture: IEyes = eyes();
  // A 1.9 mm shelf begins 49.5 degrees, about 6 mm, from each canthus.
  const strict: IHumanLashLaw = { ...HUMAN_LASH_LAW, minimumShelfDepth: 0.0019 };
  const outcome: IHumanLashOutcome = prepareHumanEyelashes(fixture.skin, undefined, strict)(pair(10, 10));
  assert.ok(outcome.success);
  const frame: Float64Array = new Float64Array(12);
  for (const set of outcome.value)
    for (const row of set.rows) {
      assert.ok(row.span[0] >= strict[row.row].medialExclusion);
      assert.ok(row.span[1] < row.margin - strict[row.row].lateralExclusion - 0.003);
      for (const root of row.roots)
        assert.ok(readHumanLashFrame(fixture.rest, root, frame) >= 0.99 * strict.minimumShelfDepth);
    }
  // No margin is 2.5 mm deep.
  const shallow: IHumanLashOutcome = prepareHumanEyelashes(
    fixture.skin, undefined, { ...HUMAN_LASH_LAW, minimumShelfDepth: 0.0025 },
  )(pair(10, 10));
  const reason: string = "no lash-bearing margin lies between the canthal exclusions";
  assert.deepEqual(shallow, {
    success: false,
    value: [],
    diagnostics: (["left", "right"] as const).flatMap((side: Side): IHumanLashDiagnostic[] =>
      (["upper", "lower"] as const).map((row: "upper" | "lower"): IHumanLashDiagnostic => ({
        side, row, path: `$skin.eyelid.${side}.${row}`, vertex: null, reason,
      }))),
  });
});

test("faults are located per side, in order, and invalid lengths read nothing", (): void => {
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const reason: string = "the longest lash must be a length from 0 to 15 mm";
  assert.deepEqual(prepareHumanEyelashes(eyes().skin, profile)(pair(Number.NaN, 15.5)), {
    success: false,
    value: [],
    diagnostics: [
      { side: "left", row: null, path: "$input.lashPair.left.length", vertex: null, reason },
      { side: "right", row: null, path: "$input.lashPair.right.length", vertex: null, reason },
    ],
  });
  assert.deepEqual({ ...profile }, { margins: 0, rows: 0, sets: 0 });

  const oneEyed: IHumanLashOutcome = prepareHumanEyelashes(eyes({ rightEye: false }).skin)(pair(-1, 10));
  assert.ok(!oneEyed.success);
  assert.deepEqual(oneEyed.diagnostics, [
    { side: "left", row: null, path: "$input.lashPair.left.length", vertex: null, reason },
    { side: "right", row: null, path: "$skin.restBones.rightEye", vertex: null, reason: "the eye has no rest frame" },
  ]);
  const left: IHumanLashOutcome = prepareHumanEyelashes(eyes({ rightEye: false }).skin)(pair(10, 10));
  assert.ok(!left.success);
  assert.deepEqual(left.value.map((set: IHumanLashSet): Side => set.side), ["left"]);

  const { skin }: IEyes = eyes({ port: false });
  const sealed: IHumanLashOutcome = prepareHumanEyelashes({
    ...skin, coordinates: new Float64Array(skin.coordinates.length),
  })(pair(10, 10));
  assert.deepEqual(sealed, {
    success: false,
    value: [],
    diagnostics: (["left", "right"] as const).map((side: Side): IHumanLashDiagnostic => ({
      side, row: null, path: `$skin.eyelid.${side}.anterior`, vertex: null, reason: "the eye has no eyelid port",
    })),
  });
});

/**
 * Eyes whose pocket is cut straight from the skin. Its wall, the first loop of
 * each eye, follows the globe under the lid from the rim, the second.
 *
 * @param reach Way along the wall from the rim at each loop vertex, metres.
 */
function pocketed(reach: (index: number) => number): IEyes {
  const fixture: IEyes = eyes({ port: false });
  for (const side of ["left", "right"] as const) {
    const first: number = side === "left" ? 0 : 7 * LOOP;
    const [cx, cy, cz]: AutoMovieVector3Tuple = fixture.centres[side];
    for (let i: number = 0; i < LOOP; ++i) {
      const theta: number = (2 * Math.PI * i) / LOOP;
      const step: number = reach(i) / OUTER;
      const alpha: number = WIDTH * Math.cos(theta) + step * Math.cos(theta);
      const beta: number = HEIGHT * Math.sin(theta) + step * Math.sin(theta);
      fixture.rest.splice(
        3 * (first + i), 3,
        cx + OUTER * Math.cos(beta) * Math.cos(alpha),
        cy + OUTER * Math.sin(beta),
        cz + (side === "right" ? 1 : -1) * OUTER * Math.cos(beta) * Math.sin(alpha),
      );
    }
  }
  return fixture;
}

test("a pocket cut straight from the skin grows its lashes on the skin's side of the rim", (): void => {
  const { skin, rest, centres }: IEyes = pocketed((): number => 0.004);
  const cut: IHumanLashSkin = {
    ...skin,
    // No owner is named for a strip.
    owners: ["head.mass", "eye.pocket", "eyelid.right", "eye.pocket.mirror", "eyelid.left"],
  };
  const outcome: IHumanLashOutcome = prepareHumanEyelashes(cut)(pair(10, 10));
  assert.ok(outcome.success);
  assert.equal(outcome.value.length, 2);
  for (const set of outcome.value) {
    // The pocket holds the first loop of each eye and the skin the second.
    const first: number = set.side === "left" ? 0 : 7 * LOOP;
    for (const row of set.rows) {
      const law: IHumanLashLaw.IRow = HUMAN_LASH_LAW[row.row];
      assert.ok(nclose(row.span[0], law.medialExclusion, 1e-15));
      assert.ok(nclose(row.span[1], row.margin - law.lateralExclusion, 1e-15));
    }
    const shafts: IHumanLashShafts = set.sample(rest);
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      for (const vertex of root.edge) assert.equal(Math.floor((vertex - first) / LOOP), 1);
      assert.equal(Math.floor((root.shelf - first) / LOOP), 0);
      for (const vertex of root.posterior) assert.equal(Math.floor((vertex - first) / LOOP), 0);
      const on: AutoMovieVector3Tuple = point(rest, root.edge[1]);
      const centre: AutoMovieVector3Tuple = centres[set.side];
      const height: number = on[1] - centre[1];
      assert.ok(root.row === "upper" ? height > 0 : height < 0);
      // The wall runs away from the fissure and the lash leaves the globe.
      const g: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash);
      const a: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash + 1);
      const outward: number =
        g[0] * (on[0] - centre[0]) + g[1] * (on[1] - centre[1]) + g[2] * (on[2] - centre[2]);
      assert.ok(outward > 0.8 * OUTER * Math.cos(root.fan), `${set.side} ${lash}: ${outward}`);
      assert.ok(root.row === "upper" ? a[1] > 0 : a[1] < 0);
    });
  }
  // Skin that hangs over the line does not turn the lashes down.
  const hooded: IEyes = pocketed((): number => 0.004);
  for (let v: number = 0; v < hooded.rest.length / 3; ++v)
    if (Math.floor((v % (7 * LOOP)) / LOOP) >= 2 && Math.sin(hooded.theta[v]!) > 0) {
      hooded.rest[3 * v] = hooded.rest[3 * v]! + 0.003;
      hooded.rest[3 * v + 1] = hooded.rest[3 * v + 1]! - 0.004 * Math.sin(hooded.theta[v]!);
    }
  const covered: IHumanLashOutcome = prepareHumanEyelashes({
    ...hooded.skin, owners: cut.owners,
  })(pair(10, 10));
  assert.deepEqual(
    covered.value.map((set: IHumanLashSet): number[] => Array.from(set.sample(hooded.rest).planes)),
    outcome.value.map((set: IHumanLashSet): number[] => Array.from(set.sample(rest).planes)),
  );
  // The shafts stand on its front edge, 4 mm before the line at the most.
  for (const set of covered.value) {
    const shafts: IHumanLashShafts = set.sample(hooded.rest);
    set.rows[0].roots.forEach((root: IHumanLashRoot, lash: number): void => {
      const [a, b]: readonly [number, number] = root.front!;
      const on: AutoMovieVector3Tuple = point(shafts.points, (set.segments + 1) * lash);
      for (let k: number = 0; k < 3; ++k) {
        const from: number = hooded.rest[3 * a + k]!;
        assert.ok(nclose(on[k]!, from + root.frontWeight! * (hooded.rest[3 * b + k]! - from), 1e-15));
      }
      const back: AutoMovieVector3Tuple = point(hooded.rest, root.edge[1]);
      assert.ok(on[0] > back[0], `${set.side} ${lash}`);
    });
  }
});

test("a cut margin grows its whole row however thin its first ring of pocket is", (): void => {
  /** Lashes per row with the pocket's first loop this far along the wall. */
  function count(reach: (index: number) => number): number[] {
    const { skin }: IEyes = pocketed(reach);
    const { value }: IHumanLashOutcome = prepareHumanEyelashes({
      ...skin, owners: ["head.mass", "eye.pocket", "eyelid.right", "eye.pocket.mirror", "eyelid.left"],
    })(pair(10, 10));
    return value.flatMap((set: IHumanLashSet): number[] =>
      set.rows.map((row: IHumanLashRow): number => row.roots.length));
  }
  const whole: number[] = count((): number => 0.004);
  assert.equal(whole.length, 4);
  assert.deepEqual(count((i: number): number => (i % 5 === 0 ? 0.003 : 0.004)), whole);
});

test("a generated lid's one chart grows the same lashes through its published stations", (): void => {
  const banded: IEyes = eyes();
  // Seven loops per eye, from the lining outwards. The inner four lie on one
  // continuous chart whose station falls from the contact edge to the skin.
  const coordinates: number[] = [];
  for (let v: number = 0; v < banded.theta.length; ++v) {
    const ring: number = Math.floor((v % (7 * LOOP)) / LOOP);
    const chart: number = v < 7 * LOOP ? 1 : 2;
    coordinates.push(ring < 4 ? chart : 0, ring < 4 ? (7 - ring) / 8 : 0, 0);
  }
  const stations: { readonly anterior: number; readonly posterior: number } = { anterior: 5 / 8, posterior: 7 / 8 };
  const skin: IHumanLashSkin = {
    ...banded.skin,
    owners: ["head.mass", "eye.left", "eye.right"],
    coordinates: Float64Array.from(coordinates),
    lidMargins: { "eye.left": stations, "eye.right": stations },
  };
  const expected: IHumanLashOutcome = prepareHumanEyelashes(banded.skin)(pair(10, 14));
  const actual: IHumanLashOutcome = prepareHumanEyelashes(skin)(pair(10, 14));
  assert.ok(expected.success && actual.success);
  assert.equal(actual.value.length, 2);
  // A blink turns the whole column, so both charts must place the same shafts.
  const blink: number[] = roll(banded, (theta: number): number => -0.4 * Math.sin(theta));
  actual.value.forEach((set: IHumanLashSet, index: number): void => {
    const reference: IHumanLashSet = expected.value[index]!;
    assert.deepEqual(set.rows, reference.rows);
    assert.deepEqual(set.vertices, reference.vertices);
    assert.deepEqual(set.sample(blink), reference.sample(blink));
  });

  // Without the stations the chart names neither a strip nor a lining.
  const { lidMargins, ...bare }: IHumanLashSkin = skin;
  assert.ok(lidMargins !== undefined);
  const refused: IHumanLashOutcome = prepareHumanEyelashes(bare)(pair(10, 14));
  assert.ok(!refused.success);
  assert.deepEqual(
    refused.diagnostics.map((item: IHumanLashDiagnostic): string => item.reason),
    ["the eye has no eyelid port", "the eye has no eyelid port"],
  );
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
  assert.throws(
    (): IHumanLashShafts => set.sample(fixture.rest, { points: new Float64Array(3), planes: new Float64Array(6) }),
    RangeError,
  );
  fixture.skin.revision = "edited";
  assert.throws((): IHumanLashOutcome => read(pair(12, 12)), /Stale lash skin generation/u);
});

test("posed lashes replay bitwise and move rigidly with the skin", (): void => {
  const { skin, rest }: IEyes = eyes();
  const first: IHumanLashSet[] = prepareHumanEyelashes(skin)(pair(10, 14)).value;
  const second: IHumanLashSet[] = prepareHumanEyelashes(skin)(pair(10, 14)).value;
  // Rodrigues' rotation by 0.7 rad about (1, 2, 3), then a translation.
  const norm: number = Math.sqrt(14);
  const x: number = 1 / norm;
  const y: number = 2 / norm;
  const z: number = 3 / norm;
  const c: number = Math.cos(0.7);
  const s: number = Math.sin(0.7);
  const q: number[] = [
    c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s,
    y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s,
    z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c),
  ];
  const shift: AutoMovieVector3Tuple = [0.1, -0.2, 0.3];
  function move(v: AutoMovieVector3Tuple, translate: number): AutoMovieVector3Tuple {
    return [
      q[0]! * v[0] + q[1]! * v[1] + q[2]! * v[2] + translate * shift[0],
      q[3]! * v[0] + q[4]! * v[1] + q[5]! * v[2] + translate * shift[1],
      q[6]! * v[0] + q[7]! * v[1] + q[8]! * v[2] + translate * shift[2],
    ];
  }
  const moved: number[] = [];
  for (let v: number = 0; v < rest.length / 3; ++v) moved.push(...move(point(rest, v), 1));
  first.forEach((set: IHumanLashSet, index: number): void => {
    const still: IHumanLashShafts = set.sample(rest);
    const again: IHumanLashShafts = second[index]!.sample(rest);
    // Replay is exact by contract: same skin, same counters, same arithmetic.
    assert.deepEqual(Array.from(again.points), Array.from(still.points));
    assert.deepEqual(Array.from(again.planes), Array.from(still.planes));
    const carried: IHumanLashShafts = set.sample(moved);
    for (let i: number = 0; i < still.points.length / 3; ++i)
      assert.ok(distance(point(carried.points, i), move(point(still.points, i), 1)) <= 1e-12);
    for (let i: number = 0; i < still.planes.length / 3; ++i)
      assert.ok(distance(point(carried.planes, i), move(point(still.planes, i), 0)) <= 1e-12);
  });
});

test("closing lids carry their own lashes, and a rigid lid turn carries them rigidly", (): void => {
  const fixture: IEyes = eyes();
  const sets: IHumanLashSet[] = prepareHumanEyelashes(fixture.skin)(pair(12, 12)).value;
  const still: IHumanLashShafts[] = sets.map((set: IHumanLashSet): IHumanLashShafts => set.sample(fixture.rest));
  // A blink turns each upper column by its share of the lid's height; the lower lid stays.
  let previous: number = Infinity;
  for (const weight of [0, 0.5, 1]) {
    const posed: number[] = roll(fixture, (theta: number): number => -weight * HEIGHT * Math.sin(theta));
    let height: number = 0;
    sets.forEach((set: IHumanLashSet, index: number): void => {
      const shafts: IHumanLashShafts = set.sample(posed);
      const rings: number = set.segments + 1;
      const upper: number = set.rows[0].roots.length;
      assert.deepEqual(
        Array.from(shafts.points.subarray(3 * rings * upper)),
        Array.from(still[index]!.points.subarray(3 * rings * upper)),
      );
      for (let lash: number = 0; lash < upper; ++lash)
        height += shafts.points[3 * (rings * lash + set.segments) + 1]!;
    });
    assert.ok(height < previous, `upper tips fall as the lids close: ${weight}`);
    previous = height;
  }
  // Every upper column turned by one angle; a lash that reads no canthus turns with it exactly.
  const angle: number = -0.2;
  const posed: number[] = roll(fixture, (): number => angle);
  sets.forEach((set: IHumanLashSet, index: number): void => {
    const shafts: IHumanLashShafts = set.sample(posed);
    const rings: number = set.segments + 1;
    const centre: AutoMovieVector3Tuple = fixture.centres[set.side];
    const carried: IHumanLashRoot[] = set.rows[0].roots.filter((root: IHumanLashRoot): boolean =>
      [...root.edge, ...root.posterior].every((vertex: number): boolean => Math.sin(fixture.theta[vertex]!) > 1e-9));
    assert.ok(carried.length >= 0.8 * set.rows[0].roots.length);
    for (const root of carried)
      for (let k: number = 0; k < rings; ++k) {
        const at: number = rings * root.order + k;
        assert.ok(distance(point(shafts.points, at), turn(point(still[index]!.points, at), centre, angle)) <= 1e-12);
      }
  });
});

test("a constant-curvature shaft lies on its circle and turns by its curl", (): void => {
  const { skin, rest }: IEyes = eyes();
  const law: IHumanLashLaw = {
    ...HUMAN_LASH_LAW,
    upper: { ...HUMAN_LASH_LAW.upper, curvatureRatio: 1, fan: 0, fanSpread: 0 },
    lower: { ...HUMAN_LASH_LAW.lower, curvatureRatio: 1, fan: 0, fanSpread: 0 },
  };
  for (const set of prepareHumanEyelashes(skin, undefined, law)(pair(12, 12)).value) {
    const shafts: IHumanLashShafts = set.sample(rest);
    const rings: number = set.segments + 1;
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const g: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash);
      const a: AutoMovieVector3Tuple = point(shafts.planes, 2 * lash + 1);
      assert.ok(nclose(Math.hypot(...g), 1, 1e-12) && nclose(Math.hypot(...a), 1, 1e-12));
      assert.ok(nclose(g[0] * a[0] + g[1] * a[1] + g[2] * a[2], 0, 1e-12));
      const origin: AutoMovieVector3Tuple = point(shafts.points, rings * lash);
      const curvature: number = root.curl / root.length;
      for (let k: number = 1; k < rings; ++k) {
        const s: number = (k * root.length) / set.segments;
        const along: number = (Math.sin(root.lift + curvature * s) - Math.sin(root.lift)) / curvature;
        const across: number = (Math.cos(root.lift) - Math.cos(root.lift + curvature * s)) / curvature;
        const expected: AutoMovieVector3Tuple = [
          origin[0] + along * g[0] + across * a[0],
          origin[1] + along * g[1] + across * a[1],
          origin[2] + along * g[2] + across * a[2],
        ];
        assert.ok(distance(point(shafts.points, rings * lash + k), expected) <= 1e-15);
      }
    });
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
      assert.ok(Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) > 0);
    }
    roots(set).forEach((root: IHumanLashRoot, lash: number): void => {
      const law: IHumanLashLaw.IRow = HUMAN_LASH_LAW[root.row];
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
          assert.ok(nclose(Math.hypot(...normal), 1, 1e-6));
          if (representation === "tube")
            for (let axis: number = 0; axis < 3; ++axis)
              assert.ok(nclose((corner[axis]! - centre[axis]!) / offset, normal[axis]!, (2 * slop) / offset));
        }
        assert.ok(offsets.every((offset: number): boolean => nclose(offset, offsets[0]!, slop)));
        radii.push(offsets[0]!);
      }
      assert.ok(nclose(radii[0]!, law.diameter / 2, slop));
      assert.ok(nclose(radii.at(-1)!, (law.taper * law.diameter) / 2, slop));
      assert.ok(radii.every((radius: number, k: number): boolean => k === 0 || radius <= radii[k - 1]! + slop));
    });
    assert.throws((): void => mesh.write({ points: new Float64Array(3), planes: new Float64Array(6) }), RangeError);
  }
});
