import { drawHumanSkinMarks } from "./drawHumanSkinMarks";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

import type { IHumanSkinMarkTable } from "./IHumanSkinMarkTable";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type * as iHumanSkinMarks from "./IHumanSkinMarks";
import type * as iHumanSkinMarksInput from "./IHumanSkinMarksInput";
import * as prepareHumanSkinMarksModule from "./prepareHumanSkinMarks";

/** Two fields by their density and one by its count, with their weights. */
interface IHumanSkinMarksInput extends Omit<iHumanSkinMarksInput.IHumanSkinMarksInput, "fields"> {
  freckleWeights: ArrayLike<number>;
  moleWeights: ArrayLike<number>;
  acneWeights: ArrayLike<number>;
  appearance: IAuthored;
}

/** The same three fields by name, an absent one empty. */
interface IHumanSkinMarks extends Pick<iHumanSkinMarks.IHumanSkinMarks, "retainedBytes"> {
  freckles: IHumanSkinMarkTable;
  moles: IHumanSkinMarkTable;
  acne: IHumanSkinMarkTable;
  sample(triangle: number, w0: number, w1: number, w2: number, out: [number, number, number]): void;
}

/** Sharp round marks whose diameters spread to a third of the largest. */
function plain(
  name: string, stream: number, weights: ArrayLike<number>, seed: number | undefined,
  population: IHumanSkinMarkField["population"], diameterMm: number, contrast: number,
): IHumanSkinMarkField {
  return {
    name, stream, seed: seed ?? 0, weights, population, amount: 1, fade: 0, diameterMm, spread: 3, contrast,
    variation: 0, softness: 0, irregularity: 0, relief: 0,
  };
}

/** Prepare the fields and read them back by name. */
function prepareHumanSkinMarks(source: IHumanSkinMarksInput): IHumanSkinMarks {
  const { seed, freckles, moles, acne }: IAuthored = source.appearance;
  const layers: IHumanSkinMarkField[] = [
    ...(freckles === undefined ? [] : [plain(
      "freckle", 1, source.freckleWeights, seed, { type: "density", perSquareCm: freckles.density }, freckles.diameterMm, freckles.contrast,
    )]),
    ...(moles === undefined ? [] : [plain(
      "mole", 2, source.moleWeights, seed, { type: "ranked", count: moles.count }, moles.diameterMm, moles.contrast,
    )]),
    ...(acne === undefined ? [] : [plain(
      "acne", 3, source.acneWeights, seed, { type: "density", perSquareCm: acne.density }, acne.diameterMm, acne.severity,
    )]),
  ];
  const marks: iHumanSkinMarks.IHumanSkinMarks = prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: layers });
  function read(name: string): IHumanSkinMarkTable {
    const at: number = layers.findIndex((layer: IHumanSkinMarkField): boolean => layer.name === name);
    return at >= 0 ? marks.tables[at]! : ({ count: 0 } as IHumanSkinMarkTable);
  }
  return {
    freckles: read("freckle"),
    moles: read("mole"),
    acne: read("acne"),
    retainedBytes: marks.retainedBytes,
    sample(triangle, w0, w1, w2, out): void {
      const all: number[] = layers.map((): number => 0);
      marks.sample(triangle, w0, w1, w2, all);
      ["freckle", "mole", "acne"].forEach((name: string, f: number): void => {
        out[f] = all[layers.findIndex((layer: IHumanSkinMarkField): boolean => layer.name === name)] ?? 0;
      });
    },
  };
}

/** A synthetic skin assembled from parametric grid patches. */
interface IFixture {
  positions: number[];
  indices: number[];
  coordinates: number[];
  owners: string[];
  freckle: number[];
  mole: number[];
  acne: number[];
}

/** Where one grid patch sits in its fixture. */
interface IPatch {
  firstVertex: number;
  firstTriangle: number;
  triangleCount: number;
  nu: number;
  nv: number;
}

/** A grid patch over parameters `s` and `t` in `[0, 1]`. */
interface IPatchOptions {
  owner: string;
  nu: number;
  nv: number;
  /** Rest position at parameters `s` and `t`, millimetres. */
  at(s: number, t: number): [number, number, number];
  freckle?: (s: number, t: number) => number;
  mole?: (s: number, t: number) => number;
  acne?: (s: number, t: number) => number;
  /** Duplicate the first column as the last, a phase seam. */
  wrap?: boolean;
}

interface IAuthored {
  seed?: number;
  freckles?: { density: number; diameterMm: number; contrast: number };
  moles?: { count: number; diameterMm: number; contrast: number };
  acne?: { density: number; diameterMm: number; severity: number };
}

function fixture(): IFixture {
  return {
    positions: [],
    indices: [],
    coordinates: [],
    owners: [],
    freckle: [],
    mole: [],
    acne: [],
  };
}

/** Append a grid of `nu` by `nv` cells, two triangles per cell. */
function patch(target: IFixture, options: IPatchOptions): IPatch {
  let owner: number = target.owners.indexOf(options.owner);
  if (owner === -1) owner = target.owners.push(options.owner) - 1;
  const firstVertex: number = target.positions.length / 3;
  const firstTriangle: number = target.indices.length / 3;
  const { nu, nv } = options;
  for (let j: number = 0; j <= nv; ++j)
    for (let i: number = 0; i <= nu; ++i) {
      const s: number = i / nu;
      const t: number = j / nv;
      const at: [number, number, number] =
        options.wrap === true && i === nu ? options.at(0, t) : options.at(s, t);
      target.positions.push(at[0] / 1000, at[1] / 1000, at[2] / 1000);
      target.coordinates.push(owner, t, s);
      target.freckle.push(options.freckle?.(s, t) ?? 0);
      target.mole.push(options.mole?.(s, t) ?? 0);
      target.acne.push(options.acne?.(s, t) ?? 0);
    }
  for (let j: number = 0; j < nv; ++j)
    for (let i: number = 0; i < nu; ++i) {
      const a: number = firstVertex + j * (nu + 1) + i;
      const b: number = a + 1;
      const d: number = a + nu + 1;
      const c: number = d + 1;
      target.indices.push(a, b, c, a, c, d);
    }
  return { firstVertex, firstTriangle, triangleCount: 2 * nu * nv, nu, nv };
}

/** A flat rectangle of `width` by `height` millimetres at `origin`. */
function plane(
  origin: [number, number, number],
  width: number,
  height: number,
): (s: number, t: number) => [number, number, number] {
  return (s: number, t: number): [number, number, number] => [
    origin[0] + s * width,
    origin[1] + t * height,
    origin[2],
  ];
}

/** The triangle and barycentric weights of a patch's parameter point. */
function locate(
  p: IPatch,
  s: number,
  t: number,
): [number, number, number, number] {
  const i: number = Math.min(Math.floor(s * p.nu), p.nu - 1);
  const j: number = Math.min(Math.floor(t * p.nv), p.nv - 1);
  const fs: number = s * p.nu - i;
  const ft: number = t * p.nv - j;
  const cell: number = p.firstTriangle + 2 * (j * p.nu + i);
  return fs >= ft
    ? [cell, 1 - fs, fs - ft, ft]
    : [cell + 1, 1 - ft, fs, ft - fs];
}

/** Freckle and mole coverage at a patch's parameter point. */
function cover(marks: IHumanSkinMarks, p: IPatch, s: number, t: number): [number, number] {
  const [triangle, w0, w1, w2] = locate(p, s, t);
  const out: [number, number, number] = [0, 0, 0];
  marks.sample(triangle, w0, w1, w2, out);
  return [out[0], out[1]];
}

function input(
  f: IFixture,
  appearance: IAuthored,
  filterRadiusMm: number | ArrayLike<number> = 0.25,
  physicalVertices?: IAutoMovieMeshPhysicalVertices,
): IHumanSkinMarksInput {
  return {
    positions: f.positions,
    indices: f.indices,
    coordinates: f.coordinates,
    owners: f.owners,
    freckleWeights: f.freckle,
    moleWeights: f.mole,
    acneWeights: f.acne,
    appearance,
    filterRadiusMm,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
  };
}

/** Whether triangle `t` belongs to patch `p`. */
function within(p: IPatch, t: number): boolean {
  return t >= p.firstTriangle && t < p.firstTriangle + p.triangleCount;
}

/** Reproducibility is bitwise: equal inputs give equal binary64 values. */
function identical(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) if (!Object.is(a[i], b[i])) return false;
  return true;
}

function sameTable(a: IHumanSkinMarkTable, b: IHumanSkinMarkTable): boolean {
  return (
    a.count === b.count &&
    identical(a.address, b.address) &&
    identical(a.ordinal, b.ordinal) &&
    identical(a.triangle, b.triangle) &&
    identical(a.weights, b.weights) &&
    identical(a.centre, b.centre) &&
    identical(a.radiusMm, b.radiusMm)
  );
}

/** Rest distance between two marks' centres or a mark and a point, metres. */
function distance(a: ArrayLike<number>, at: number, b: ArrayLike<number>, bt: number): number {
  return AutoMovieGeometryMath.hypot(a[at]! - b[bt]!, a[at + 1]! - b[bt + 1]!, a[at + 2]! - b[bt + 2]!);
}

const ONE: () => number = (): number => 1;

test("integrates regional freckle density over rest area with Poisson counts", () => {
  // Three equal 25 cm^2 patches weighted 1, 0.25 and 0. With density 4 per
  // cm^2 the expected counts are 100, 25 and 0 per seed. Over 200 seeds the
  // means lie within four standard errors, sqrt(mean / 200), and the
  // exposed patch's variance-to-mean ratio within four standard errors,
  // sqrt(2 / 199), of the Poisson value one.
  const f: IFixture = fixture();
  const exposed: IPatch = patch(f, { owner: "a", nu: 10, nv: 10, at: plane([0, 0, 0], 50, 50), freckle: ONE });
  const shaded: IPatch = patch(f, { owner: "b", nu: 10, nv: 10, at: plane([100, 0, 0], 50, 50), freckle: (): number => 0.25 });
  const none: IPatch = patch(f, { owner: "c", nu: 10, nv: 10, at: plane([200, 0, 0], 50, 50) });
  const seeds: number = 200;
  const exposedCounts: number[] = [];
  let shadedTotal: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(
      input(f, { seed, freckles: { density: 4, diameterMm: 3, contrast: 0.6 } }),
    );
    let a: number = 0;
    for (let m: number = 0; m < marks.freckles.count; ++m) {
      const t: number = marks.freckles.triangle[m]!;
      if (within(exposed, t)) ++a;
      else if (within(shaded, t)) ++shadedTotal;
      else assert.fail(`seed ${seed}: freckle centred on zero-weight skin (${within(none, t)})`);
    }
    exposedCounts.push(a);
  }
  const mean: number = exposedCounts.reduce((x: number, y: number): number => x + y, 0) / seeds;
  const variance: number =
    exposedCounts.reduce((x: number, y: number): number => x + (y - mean) * (y - mean), 0) / (seeds - 1);
  assert.ok(nclose(mean, 100, 4 * Math.sqrt(100 / seeds)), `exposed mean ${mean}`);
  assert.ok(nclose(shadedTotal / seeds, 25, 4 * Math.sqrt(25 / seeds)), `shaded mean ${shadedTotal / seeds}`);
  assert.ok(nclose(variance / mean, 1, 4 * Math.sqrt(2 / (seeds - 1))), `dispersion ${variance / mean}`);
});

test("integrates density over a curved, seamed patch by its rest area", () => {
  // A 32-sided prism of radius 20 mm and height 40 mm has area
  // 32 * 2 * 20 * sin(pi / 32) * 40 mm^2, about 50.17 cm^2. Density 3 per
  // cm^2 gives mean 3 * area; 100 seeds bound the mean within four standard
  // errors.
  const f: IFixture = fixture();
  const n: number = 32;
  patch(f, {
    owner: "limb",
    nu: n,
    nv: 8,
    wrap: true,
    at: (s: number, t: number): [number, number, number] => [
      20 * AutoMovieGeometryMath.cos(2 * Math.PI * s),
      40 * t,
      20 * AutoMovieGeometryMath.sin(2 * Math.PI * s),
    ],
    freckle: ONE,
  });
  const area: number = (n * 2 * 20 * AutoMovieGeometryMath.sin(Math.PI / n) * 40) / 100;
  const seeds: number = 100;
  let total: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed)
    total += prepareHumanSkinMarks(
      input(f, { seed, freckles: { density: 3, diameterMm: 2, contrast: 1 } }),
    ).freckles.count;
  const expected: number = 3 * area;
  assert.ok(nclose(total / seeds, expected, 4 * Math.sqrt(expected / seeds)), `mean ${total / seeds} of ${expected}`);
});

test("preserves a fractional expectation", () => {
  // A 1 cm^2 patch at density 0.3 expects 0.3 freckles; 4000 seeds bound
  // the mean by 4 * sqrt(0.3 / 4000).
  const small: IFixture = fixture();
  patch(small, { owner: "a", nu: 2, nv: 2, at: plane([0, 0, 0], 10, 10), freckle: ONE });
  const seeds: number = 4000;
  let freckles: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed)
    freckles += prepareHumanSkinMarks(
      input(small, { seed, freckles: { density: 0.3, diameterMm: 2, contrast: 1 } }),
    ).freckles.count;
  assert.ok(nclose(freckles / seeds, 0.3, 4 * Math.sqrt(0.3 / seeds)), `freckle mean ${freckles / seeds}`);
});

test("allocates moles by eligible area and follows interpolated eligibility", () => {
  // Eligible areas 16 and 32 cm^2, an ineligible 16 cm^2 palm and a 16 cm^2
  // strip whose eligibility rises linearly from 0 to 1 across one cell, an
  // integral of 8 cm^2. Shares are 2/7, 4/7 and 1/7 of 4000 moles, each
  // within four binomial standard errors. Within the strip the density is
  // proportional to x, so the mean of x is 2/3 with standard deviation
  // sqrt(1/18); a uniform point per triangle would give 5/9 instead.
  const f: IFixture = fixture();
  const a: IPatch = patch(f, { owner: "a", nu: 4, nv: 4, at: plane([0, 0, 0], 40, 40), mole: ONE });
  const b: IPatch = patch(f, { owner: "b", nu: 4, nv: 8, at: plane([100, 0, 0], 40, 80), mole: ONE });
  const palm: IPatch = patch(f, { owner: "palm", nu: 4, nv: 4, at: plane([200, 0, 0], 40, 40) });
  const strip: IPatch = patch(f, {
    owner: "strip",
    nu: 1,
    nv: 4,
    at: plane([300, 0, 0], 40, 40),
    mole: (s: number): number => s,
  });
  const seeds: number = 20;
  const counts: [number, number, number] = [0, 0, 0];
  let stripX: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(
      input(f, { seed, moles: { count: 200, diameterMm: 4, contrast: 1 } }),
    );
    assert.equal(marks.moles.count, 200);
    for (let m: number = 0; m < marks.moles.count; ++m) {
      const t: number = marks.moles.triangle[m]!;
      assert.ok(!within(palm, t), `seed ${seed}: mole on ineligible skin`);
      if (within(a, t)) ++counts[0];
      else if (within(b, t)) ++counts[1];
      else {
        assert.ok(within(strip, t));
        ++counts[2];
        const x: number = (marks.moles.centre[3 * m]! * 1000 - 300) / 40;
        assert.ok(x > 0, `mole at zero eligibility, x ${x}`);
        stripX += x;
      }
    }
  }
  const total: number = 200 * seeds;
  for (const [index, share] of [[0, 2 / 7], [1, 4 / 7], [2, 1 / 7]] as const)
    assert.ok(
      nclose(counts[index] / total, share, 4 * Math.sqrt((share * (1 - share)) / total)),
      `share ${index}: ${counts[index] / total}`,
    );
  assert.ok(nclose(stripX / counts[2], 2 / 3, 4 * Math.sqrt(1 / 18 / counts[2])), `strip mean x ${stripX / counts[2]}`);
});

test("spreads diameters log-uniformly across the authored range", () => {
  // Diameters lie in [d / 3, d]. Log-uniform draws give ln(diameter / d) a
  // mean of -ln(3) / 2 and a standard deviation of ln(3) / sqrt(12); about
  // 1000 draws per field bound the mean within four standard errors, and the
  // extremes reach within 2 percent of both ends.
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 10, nv: 10, at: plane([0, 0, 0], 50, 50), freckle: ONE, mole: ONE });
  const fields: [string, number, (marks: IHumanSkinMarks) => IHumanSkinMarkTable][] = [
    ["freckle", 5, (marks: IHumanSkinMarks): IHumanSkinMarkTable => marks.freckles],
    ["mole", 6, (marks: IHumanSkinMarks): IHumanSkinMarkTable => marks.moles],
  ];
  for (const [name, largest, read] of fields) {
    const logs: number[] = [];
    for (let seed: number = 0; seed < 10; ++seed) {
      const marks: IHumanSkinMarks = prepareHumanSkinMarks(
        input(f, {
          seed,
          freckles: { density: 4, diameterMm: 5, contrast: 1 },
          moles: { count: 100, diameterMm: 6, contrast: 1 },
        }),
      );
      const table: IHumanSkinMarkTable = read(marks);
      for (let m: number = 0; m < table.count; ++m) {
        const diameter: number = 2 * table.radiusMm[m]!;
        assert.ok(diameter >= largest / 3 && diameter <= largest, `${name} diameter ${diameter}`);
        logs.push(AutoMovieGeometryMath.log(diameter / largest));
      }
    }
    const mean: number = logs.reduce((x: number, y: number): number => x + y, 0) / logs.length;
    assert.ok(logs.length >= 800, `${name} draws ${logs.length}`);
    assert.ok(
      nclose(mean, -AutoMovieGeometryMath.log(3) / 2, (4 * AutoMovieGeometryMath.log(3)) / Math.sqrt(12) / Math.sqrt(logs.length)),
      `${name} mean log ${mean}`,
    );
    assert.ok(Math.min(...logs) < AutoMovieGeometryMath.log(1 / 3) + 0.02, `${name} smallest`);
    assert.ok(Math.max(...logs) > -0.02, `${name} largest`);
  }
});

test("filters coverage conserving each mark's pigment and keeps small marks visible", () => {
  // One mole of contrast 0.8. A Riemann sum over a 0.01 mm grid integrates
  // its coverage; filtering by any disc conserves contrast * pi * r^2. The
  // unfiltered half-coverage radius is the mark's own within one step,
  // and its area-equivalent diameter, 2 * sqrt(integral / (pi * peak)), is
  // the mark's own. A 2 mm filter lowers the peak below
  // contrast * (r / 2)^2 and widens the equivalent diameter to at least the
  // filter's, so the spot fades instead of vanishing.
  const f: IFixture = fixture();
  const sheet: IPatch = patch(f, { owner: "a", nu: 8, nv: 8, at: plane([0, 0, 0], 40, 40), mole: ONE });
  let seed: number = 0;
  let found: IHumanSkinMarks | undefined;
  for (; seed < 64 && found === undefined; ++seed) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(
      input(f, { seed, moles: { count: 1, diameterMm: 2, contrast: 0.8 } }, 0),
    );
    const x: number = marks.moles.centre[0]! * 1000;
    const y: number = marks.moles.centre[1]! * 1000;
    if (x > 6 && x < 34 && y > 6 && y < 34) found = marks;
  }
  assert.ok(found !== undefined, "a mole away from the border");
  const cx: number = found.moles.centre[0]! * 1000;
  const cy: number = found.moles.centre[1]! * 1000;
  const r: number = found.moles.radiusMm[0]!;
  const step: number = 0.01;
  for (const filter of [0, 0.5, 2]) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(
      input(f, { seed: seed - 1, moles: { count: 1, diameterMm: 2, contrast: 0.8 } }, filter),
    );
    assert.ok(nclose(marks.moles.centre[0]! * 1000, cx, 1e-9), "same centre at every filter");
    let integral: number = 0;
    let peak: number = 0;
    let halfRadius: number = 0;
    const span: number = r + filter + 1;
    for (let gy: number = -span; gy <= span; gy += step)
      for (let gx: number = -span; gx <= span; gx += step) {
        const c: number = cover(marks, sheet, (cx + gx) / 40, (cy + gy) / 40)[1];
        integral += c * step * step;
        if (c > peak) peak = c;
      }
    for (let gx: number = 0; gx <= span; gx += step / 4)
      if (cover(marks, sheet, (cx + gx) / 40, cy / 40)[1] >= 0.4) halfRadius = gx;
    assert.ok(nclose(integral, 0.8 * Math.PI * r * r, 0.02 * 0.8 * Math.PI * r * r), `filter ${filter}: integral ${integral}`);
    const equivalent: number = 2 * Math.sqrt(integral / (Math.PI * peak));
    if (filter === 0) {
      assert.ok(nclose(peak, 0.8, 1e-12), `unfiltered peak ${peak}`);
      assert.ok(nclose(halfRadius, r, step), `half radius ${halfRadius} of ${r}`);
      assert.ok(nclose(equivalent, 2 * r, 0.03 * 2 * r), `equivalent diameter ${equivalent}`);
    }
    if (filter === 2) {
      assert.ok(peak > 0 && peak <= 0.8 * (r / 2) * (r / 2) + 1e-12, `filtered peak ${peak}`);
      assert.ok(equivalent >= 0.97 * 2 * filter, `filtered diameter ${equivalent}`);
    }
  }
});

test("draws at the largest seed and redraws every mark for another one", () => {
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 6, nv: 6, at: plane([0, 0, 0], 30, 30), freckle: ONE, mole: ONE });
  const fields: IAuthored = {
    freckles: { density: 3, diameterMm: 3, contrast: 0.7 },
    moles: { count: 7, diameterMm: 3, contrast: 0.9 },
  };
  const zero: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { ...fields, seed: 0 }));
  const largest: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { ...fields, seed: 0xffffffff }));
  assert.ok(largest.freckles.count > 0 && largest.moles.count === 7);
  assert.ok(!identical(largest.freckles.centre, zero.freckles.centre), "the largest seed redraws freckles");
  assert.ok(!identical(largest.moles.centre, zero.moles.centre), "the largest seed redraws moles");
});

test("draws and retains nothing for a zero density or count", () => {
  const f: IFixture = fixture();
  const sheet: IPatch = patch(f, { owner: "a", nu: 4, nv: 4, at: plane([0, 0, 0], 20, 20), freckle: ONE, mole: ONE });
  const requests: IAuthored[] = [
    {},
    { freckles: { density: 0, diameterMm: 4, contrast: 1 } },
    { moles: { count: 0, diameterMm: 4, contrast: 1 } },
    { acne: { density: 0, diameterMm: 5, severity: 1 } },
  ];
  for (const request of requests) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { ...request, seed: 5 }));
    assert.equal(marks.freckles.count + marks.moles.count + marks.acne.count, 0);
    assert.equal(marks.retainedBytes, 0);
    for (let s: number = 0.05; s < 1; s += 0.1)
      assert.ok(cover(marks, sheet, s, 1 - s).every((c: number): boolean => c === 0));
  }
  // Ineligible skin everywhere cannot honour a mole count, so none is drawn.
  const palm: IFixture = fixture();
  patch(palm, { owner: "palm", nu: 4, nv: 4, at: plane([0, 0, 0], 20, 20) });
  assert.equal(
    prepareHumanSkinMarks(input(palm, { moles: { count: 5, diameterMm: 4, contrast: 1 } })).moles.count,
    0,
  );
});

test("saturates coverage within [0, 1] at the largest density, size and contrast", () => {
  // 25 cm^2 at 40 per cm^2 expects 1000 freckles, within four Poisson
  // standard deviations for one seed.
  const f: IFixture = fixture();
  const sheet: IPatch = patch(f, { owner: "a", nu: 10, nv: 10, at: plane([0, 0, 0], 50, 50), freckle: ONE });
  const marks: IHumanSkinMarks = prepareHumanSkinMarks(
    input(f, { seed: 11, freckles: { density: 40, diameterMm: 6, contrast: 1 } }, 0.4),
  );
  assert.ok(nclose(marks.freckles.count, 1000, 4 * Math.sqrt(1000)), `count ${marks.freckles.count}`);
  let highest: number = 0;
  for (let i: number = 0; i < 100; ++i)
    for (let j: number = 0; j < 100; ++j) {
      const [freckle, mole] = cover(marks, sheet, (i + 0.5) / 100, (j + 0.5) / 100);
      assert.ok(freckle >= 0 && freckle <= 1 && mole === 0, `coverage ${freckle}`);
      if (freckle > highest) highest = freckle;
    }
  assert.ok(highest > 0.99, `highest ${highest}`);
});

test("refuses weights and meshes outside their contracts", () => {
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 2, nv: 2, at: plane([0, 0, 0], 10, 10), freckle: ONE, mole: ONE });
  const cases: [IHumanSkinMarksInput, string][] = [
    [input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }, -0.1), "filter"],
    [input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }, [0.1]), "one value per triangle"],
    [{ ...input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }), moleWeights: f.mole.map((): number => 1.5) }, "mole weight"],
    [{ ...input(f, { freckles: { density: 1, diameterMm: 3, contrast: 1 } }), freckleWeights: [1] }, "one value per vertex"],
    [{ ...input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }), indices: [...f.indices.slice(0, -1), 99] }, "names no vertex"],
    [{ ...input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }), coordinates: f.coordinates.map((x: number, i: number): number => (i % 3 === 0 ? 7 : x)) }, "surface owner"],
    [{ ...input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }), positions: [Number.MAX_VALUE, ...f.positions.slice(1)] }, "overflows the squared distance"],
    [{ ...input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }), coordinates: f.coordinates.slice(3) }, "misaligned"],
  ];
  for (const [request, fragment] of cases)
    assert.ok(throwsError((): unknown => prepareHumanSkinMarks(request), fragment), fragment);
  const marks: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { moles: { count: 1, diameterMm: 3, contrast: 1 } }));
  assert.ok(throwsError((): void => marks.sample(8, 1, 0, 0, [0, 0, 0]), "outside the mesh"));
  assert.ok(throwsError((): unknown => marks.moles.point(1), "no mark"));
});

test("keeps each field's stream when other fields, contrast or counts change", () => {
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 8, nv: 8, at: plane([0, 0, 0], 40, 40), freckle: ONE, mole: ONE });
  const freckles: NonNullable<IAuthored["freckles"]> = { density: 2, diameterMm: 3, contrast: 0.5 };
  const moles: NonNullable<IAuthored["moles"]> = { count: 6, diameterMm: 4, contrast: 0.9 };
  const both: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed: 3, freckles, moles }));
  const onlyFreckles: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed: 3, freckles }));
  const onlyMoles: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed: 3, moles }));
  assert.ok(sameTable(both.freckles, onlyFreckles.freckles), "moles leave freckles unchanged");
  assert.ok(sameTable(both.moles, onlyMoles.moles), "freckles leave moles unchanged");
  const faint: IHumanSkinMarks = prepareHumanSkinMarks(
    input(f, { seed: 3, freckles: { ...freckles, contrast: 0.1 }, moles: { ...moles, contrast: 0.2 } }),
  );
  assert.ok(nclose(faint.freckles.contrast, 0.1, 0) && nclose(faint.moles.contrast, 0.2, 0));
  assert.ok(identical(faint.freckles.centre, both.freckles.centre) && identical(faint.moles.radiusMm, both.moles.radiusMm));
  // Denser freckles keep every earlier
  const denser: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed: 3, freckles: { ...freckles, density: 3 } }));
  const kept: Set<string> = new Set();
  for (let m: number = 0; m < denser.freckles.count; ++m)
    kept.add(
      `${denser.freckles.address[2 * m]}:${denser.freckles.address[2 * m + 1]}:${denser.freckles.ordinal[m]}:${denser.freckles.centre[3 * m]}`,
    );
  for (let m: number = 0; m < both.freckles.count; ++m)
    assert.ok(
      kept.has(`${both.freckles.address[2 * m]}:${both.freckles.address[2 * m + 1]}:${both.freckles.ordinal[m]}:${both.freckles.centre[3 * m]}`),
      `freckle ${m} lost`,
    );
  assert.ok(denser.freckles.count > both.freckles.count);
});

test("ignores vertex numbering, triangle order and corner rotation", () => {
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 6, nv: 6, at: plane([0, 0, 0], 30, 30), freckle: ONE, mole: ONE });
  patch(f, {
    owner: "b",
    nu: 12,
    nv: 4,
    wrap: true,
    at: (s: number, t: number): [number, number, number] => [
      100 + 10 * AutoMovieGeometryMath.cos(2 * Math.PI * s),
      20 * t,
      10 * AutoMovieGeometryMath.sin(2 * Math.PI * s),
    ],
    freckle: (s: number): number => 0.5 + 0.5 * s,
    mole: ONE,
  });
  const vertexCount: number = f.positions.length / 3;
  const triangleCount: number = f.indices.length / 3;
  // Reverse the vertices and triangles, and rotate every triangle's corners.
  const renumber: (v: number) => number = (v: number): number => vertexCount - 1 - v;
  const g: IFixture = { ...fixture(), owners: f.owners };
  g.positions = new Array<number>(f.positions.length);
  g.coordinates = new Array<number>(f.coordinates.length);
  g.freckle = new Array<number>(vertexCount);
  g.mole = new Array<number>(vertexCount);
  g.acne = new Array<number>(vertexCount).fill(0);
  for (let v: number = 0; v < vertexCount; ++v) {
    for (let k: number = 0; k < 3; ++k) {
      g.positions[3 * renumber(v) + k] = f.positions[3 * v + k]!;
      g.coordinates[3 * renumber(v) + k] = f.coordinates[3 * v + k]!;
    }
    g.freckle[renumber(v)] = f.freckle[v]!;
    g.mole[renumber(v)] = f.mole[v]!;
  }
  for (let t: number = triangleCount - 1; t >= 0; --t)
    g.indices.push(
      renumber(f.indices[3 * t + 1]!),
      renumber(f.indices[3 * t + 2]!),
      renumber(f.indices[3 * t]!),
    );
  const authored: IAuthored = {
    seed: 17,
    freckles: { density: 6, diameterMm: 4, contrast: 0.8 },
    moles: { count: 12, diameterMm: 5, contrast: 0.8 },
  };
  const original: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored));
  const permuted: IHumanSkinMarks = prepareHumanSkinMarks(input(g, authored));
  for (const [x, y] of [
    [original.freckles, permuted.freckles],
    [original.moles, permuted.moles],
  ] as const) {
    assert.ok(x.count > 0 && x.count === y.count);
    assert.ok(identical(x.address, y.address) && identical(x.ordinal, y.ordinal) && identical(x.radiusMm, y.radiusMm));
    for (let m: number = 0; m < x.count; ++m) {
      assert.ok(distance(x.centre, 3 * m, y.centre, 3 * m) <= 1e-15, `centre ${m}`);
      assert.equal(y.triangle[m], triangleCount - 1 - x.triangle[m]!);
      // Corners (a, b, c) became (b, c, a).
      for (let k: number = 0; k < 3; ++k)
        assert.ok(nclose(y.weights[3 * m + k]!, x.weights[3 * m + ((k + 1) % 3)]!, 1e-15));
    }
  }
  // The same rest point samples the same coverage through either numbering.
  for (let m: number = 0; m < original.freckles.count; ++m) {
    const t: number = original.freckles.triangle[m]!;
    const w: Float64Array = original.freckles.weights;
    const a: [number, number, number] = [0, 0, 0];
    const b: [number, number, number] = [0, 0, 0];
    original.sample(t, w[3 * m]!, w[3 * m + 1]!, w[3 * m + 2]!, a);
    permuted.sample(triangleCount - 1 - t, w[3 * m + 1]!, w[3 * m + 2]!, w[3 * m]!, b);
    assert.ok(nclose(a[0], b[0], 1e-12) && nclose(a[1], b[1], 1e-12) && a[0] > 0, `coverage at freckle ${m}`);
  }
});

test("carries a mark across a welded seam once and stops at a declared slit", () => {
  // A 24-sided prism whose last column duplicates the first at equal rest
  // positions. A dense field puts some freckle within half its radius of the
  // seam; the seam point beside it samples equally from both sides. When
  // physical vertices declare the duplicates distinct, the seam is a slit and
  // the far side stays bare, so only the welding carries the mark over.
  const f: IFixture = fixture();
  const n: number = 24;
  const radius: number = 15;
  const tube: IPatch = patch(f, {
    owner: "tube",
    nu: n,
    nv: 6,
    wrap: true,
    at: (s: number, t: number): [number, number, number] => [
      radius * AutoMovieGeometryMath.cos(2 * Math.PI * s),
      30 * t,
      radius * AutoMovieGeometryMath.sin(2 * Math.PI * s),
    ],
    freckle: ONE,
  });
  // Contrast below one keeps every composite short of saturation.
  const authored: IAuthored = { seed: 2, freckles: { density: 8, diameterMm: 6, contrast: 0.5 } };
  const welded: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored));
  const vertexCount: number = f.positions.length / 3;
  const slit: IAutoMovieMeshPhysicalVertices = {
    sources: Array.from({ length: vertexCount }, (_: unknown, id: number) => ({ domain: "fixture.slit", id })),
    vertices: Array.from({ length: vertexCount }, (_: unknown, v: number): number => v),
  };
  const cut: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored, 0.25, slit));
  assert.ok(sameTable(welded.freckles, cut.freckles), "seams never move centres");
  let checked: number = 0;
  for (let m: number = 0; m < welded.freckles.count; ++m) {
    const x: number = welded.freckles.centre[3 * m]! * 1000;
    const y: number = welded.freckles.centre[3 * m + 1]! * 1000;
    const z: number = welded.freckles.centre[3 * m + 2]! * 1000;
    const r: number = welded.freckles.radiusMm[m]!;
    // Distance to the seam line x = radius, z = 0 along the surface.
    if (!(x > 0 && Math.abs(z) < 0.5 * r && y > r + 2 && y < 30 - r - 2)) continue;
    const t: number = y / 30;
    const first: [number, number] = cover(welded, tube, 0, t);
    const last: [number, number] = cover(welded, tube, 1, t);
    assert.ok(first[0] > 0 && nclose(first[0], last[0], 1e-12), `freckle ${m}: ${first[0]} and ${last[0]}`);
    const side: number = z >= 0 ? 0 : 1;
    const near: [number, number] = cover(cut, tube, side, t);
    const far: [number, number] = cover(cut, tube, 1 - side, t);
    assert.ok(near[0] > 0, `freckle ${m} near side`);
    // Other freckles may still reach the far edge on their own side.
    assert.ok(far[0] < first[0], `freckle ${m} crossed a slit`);
    ++checked;
  }
  assert.ok(checked > 0, "some freckle lies on the seam");
  for (let m: number = 1; m < welded.freckles.count; ++m)
    for (let k: number = 0; k < m; ++k)
      assert.ok(distance(welded.freckles.centre, 3 * m, welded.freckles.centre, 3 * k) > 1e-9, "no duplicate centre");
});

test("never transfers a mark across a fold or a posed contact", () => {
  // One connected sheet folds back on itself 0.5 mm above, through a 0.5 mm
  // hinge at x = 20 mm. Freckles centre only on the lower leaf. The point of
  // the upper leaf straight above a centre lies 0.5 mm away in space, inside
  // every mark of at least 1 mm radius, yet 20 mm or more away along the
  // surface for a centre below x = 15 mm, so it must stay bare.
  const f: IFixture = fixture();
  const length: number = 40.5;
  const leaf: IPatch = patch(f, {
    owner: "fold",
    nu: 81,
    nv: 20,
    // Half-millimetre columns put both creases exactly on vertex columns.
    at: (s: number, t: number): [number, number, number] => {
      const u: number = Math.round(s * 81) * 0.5;
      if (u <= 20) return [u, 20 * t, 0];
      if (u <= 20.5) return [20, 20 * t, u - 20];
      return [20 - (u - 20.5), 20 * t, 0.5];
    },
    // Columns up to 19.5 mm; cells beside them still lie on the lower leaf.
    freckle: (s: number): number => (Math.round(s * 81) * 0.5 <= 19.5 ? 1 : 0),
  });
  const authored: IAuthored = { seed: 9, freckles: { density: 6, diameterMm: 6, contrast: 1 } };
  const marks: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored));
  const below: [number, number][] = [];
  for (let m: number = 0; m < marks.freckles.count; ++m) {
    const x: number = marks.freckles.centre[3 * m]! * 1000;
    const y: number = marks.freckles.centre[3 * m + 1]! * 1000;
    assert.ok(marks.freckles.centre[3 * m + 2]! === 0 && x <= 20, `freckle ${m} off the lower leaf`);
    // The leaf above is 0.5 mm away, inside the mark in straight distance.
    assert.ok(marks.freckles.radiusMm[m]! >= 1, `freckle ${m} radius`);
    if (x < 15 && y > 0.5 && y < 19.5) below.push([x, y]);
  }
  assert.ok(below.length > 10, `freckles checked ${below.length}`);
  const above: (x: number, y: number) => [number, number] = (x: number, y: number): [number, number] =>
    cover(marks, leaf, (20.5 + (20 - x)) / length, y / 20);
  const before: number[] = [];
  for (const [x, y] of below) {
    assert.equal(above(x, y)[0], 0, `fold at ${x}, ${y}`);
    before.push(cover(marks, leaf, x / length, y / 20)[0]);
  }
  // Press the upper leaf onto the lower one in a pose written into the very
  // buffer the marks were prepared from. The samples stay, and the
  // bindings still name lower-leaf triangles at their rest weights.
  for (let v: number = 0; v < f.positions.length / 3; ++v)
    if (f.positions[3 * v + 2]! > 0) f.positions[3 * v + 2] = 0;
  below.forEach(([x, y]: [number, number], i: number): void => {
    assert.equal(above(x, y)[0], 0, "posed contact");
    assert.equal(cover(marks, leaf, x / length, y / 20)[0], before[i]);
  });
  for (let m: number = 0; m < marks.freckles.count; ++m) {
    const column: number = ((marks.freckles.triangle[m]! - leaf.firstTriangle) >> 1) % leaf.nu;
    assert.ok(column < 40, `freckle ${m} bound beyond the lower leaf`);
  }
});

test("binds every centre to its triangle so posed corners carry it", () => {
  // The bound weights rebuild the rest centre, and under an affine pose
  // X' = A X + b the same weights give A centre + b exactly, the point a
  // flat posed triangle draws.
  const f: IFixture = fixture();
  patch(f, {
    owner: "dome",
    nu: 16,
    nv: 8,
    wrap: true,
    at: (s: number, t: number): [number, number, number] => {
      const polar: number = 0.5 * Math.PI * t;
      return [30 * AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.cos(2 * Math.PI * s), 30 * AutoMovieGeometryMath.sin(polar), 30 * AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.sin(2 * Math.PI * s)];
    },
    freckle: ONE,
    mole: ONE,
  });
  const marks: IHumanSkinMarks = prepareHumanSkinMarks(
    input(f, { seed: 21, freckles: { density: 2, diameterMm: 3, contrast: 1 }, moles: { count: 30, diameterMm: 3, contrast: 1 } }),
  );
  const pose: (p: [number, number, number]) => [number, number, number] = (p: [number, number, number]): [number, number, number] => [
    0.8 * p[0] - 0.6 * p[1] + 0.1 * p[2] + 0.3,
    0.6 * p[0] + 0.8 * p[1] - 0.2 * p[2] - 1.2,
    0.2 * p[0] + 1.1 * p[2] + 0.05,
  ];
  for (const table of [marks.freckles, marks.moles]) {
    assert.ok(table.count > 0);
    for (let m: number = 0; m < table.count; ++m) {
      const { vertices, weights } = table.point(m);
      assert.ok(weights.every((w: number): boolean => w >= 0) && nclose(weights[0] + weights[1] + weights[2], 1, 1e-12));
      const rest: [number, number, number] = [0, 0, 0];
      const posed: [number, number, number] = [0, 0, 0];
      for (let k: number = 0; k < 3; ++k) {
        const v: number = vertices[k];
        const corner: [number, number, number] = [f.positions[3 * v]!, f.positions[3 * v + 1]!, f.positions[3 * v + 2]!];
        const moved: [number, number, number] = pose(corner);
        for (let axis: number = 0; axis < 3; ++axis) {
          rest[axis] += weights[k] * corner[axis]!;
          posed[axis] += weights[k] * moved[axis]!;
        }
      }
      const centre: [number, number, number] = [table.centre[3 * m]!, table.centre[3 * m + 1]!, table.centre[3 * m + 2]!];
      assert.ok(distance(rest, 0, centre, 0) <= 1e-15, `rest centre ${m}`);
      assert.ok(distance(posed, 0, pose(centre), 0) <= 1e-12, `posed centre ${m}`);
    }
  }
});

test("retains a bounded number of bytes per mark beside the rest mesh copy", () => {
  // Budget: the rest positions and corners (24 bytes per vertex, 12 per
  // triangle), the support row offsets (4 per triangle plus one) and at most
  // 200 bytes per mark for its columns and support entries on 5 mm cells.
  const f: IFixture = fixture();
  patch(f, { owner: "a", nu: 20, nv: 20, at: plane([0, 0, 0], 100, 100), freckle: ONE, mole: ONE });
  const marks: IHumanSkinMarks = prepareHumanSkinMarks(
    input(f, { seed: 4, freckles: { density: 4, diameterMm: 6, contrast: 1 }, moles: { count: 50, diameterMm: 6, contrast: 1 } }, 0.4),
  );
  const vertexCount: number = f.positions.length / 3;
  const triangleCount: number = f.indices.length / 3;
  const count: number = marks.freckles.count + marks.moles.count;
  assert.ok(count > 300, `marks ${count}`);
  const fixed: number = 24 * vertexCount + 16 * triangleCount + 4;
  assert.ok(marks.retainedBytes > fixed && marks.retainedBytes <= fixed + 200 * count, `bytes ${marks.retainedBytes} for ${count} marks`);
});

test("scatters inflamed spots by their own weights and stream", () => {
  // 25 cm^2 patches weighted 1 and 0.5 at density 2 expect 50 and 25 spots.
  // Over 100 seeds each mean lies within four Poisson standard errors.
  const f: IFixture = fixture();
  const face: IPatch = patch(f, { owner: "a", nu: 10, nv: 10, at: plane([0, 0, 0], 50, 50), freckle: ONE, mole: ONE, acne: ONE });
  const back: IPatch = patch(f, { owner: "b", nu: 10, nv: 10, at: plane([100, 0, 0], 50, 50), acne: (): number => 0.5 });
  const bare: IPatch = patch(f, { owner: "c", nu: 10, nv: 10, at: plane([200, 0, 0], 50, 50), freckle: ONE });
  const acne: NonNullable<IAuthored["acne"]> = { density: 2, diameterMm: 6, severity: 0.6 };
  const seeds: number = 100;
  const counts: [number, number] = [0, 0];
  for (let seed: number = 0; seed < seeds; ++seed) {
    const marks: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed, acne }));
    assert.equal(marks.freckles.count + marks.moles.count, 0);
    for (let m: number = 0; m < marks.acne.count; ++m) {
      const t: number = marks.acne.triangle[m]!;
      assert.ok(!within(bare, t), "spot on zero-weight skin");
      ++counts[within(face, t) ? 0 : 1];
      assert.ok(marks.acne.radiusMm[m]! <= 3);
    }
    assert.ok(marks.acne.triangle.every((t: number): boolean => within(face, t) || within(back, t)));
  }
  assert.ok(nclose(counts[0] / seeds, 50, 4 * Math.sqrt(50 / seeds)), `face ${counts[0] / seeds}`);
  assert.ok(nclose(counts[1] / seeds, 25, 4 * Math.sqrt(25 / seeds)), `back ${counts[1] / seeds}`);

  const freckles: NonNullable<IAuthored["freckles"]> = { density: 2, diameterMm: 6, contrast: 0.6 };
  const moles: NonNullable<IAuthored["moles"]> = { count: 6, diameterMm: 4, contrast: 0.9 };
  const all: IHumanSkinMarks = prepareHumanSkinMarks(input(f, { seed: 3, freckles, moles, acne }));
  assert.ok(sameTable(all.freckles, prepareHumanSkinMarks(input(f, { seed: 3, freckles })).freckles));
  assert.ok(sameTable(all.moles, prepareHumanSkinMarks(input(f, { seed: 3, moles })).moles));
  assert.ok(sameTable(all.acne, prepareHumanSkinMarks(input(f, { seed: 3, acne })).acne));
  assert.ok(!identical(all.acne.centre, all.freckles.centre), "fields draw apart");
  const out: [number, number, number] = [0, 0, 0];
  const w: Float64Array = all.acne.weights;
  all.sample(all.acne.triangle[0]!, w[0]!, w[1]!, w[2]!, out);
  assert.ok(out[2] >= 0.6 - 1e-12 && out[2] <= 1, `spot coverage ${out[2]}`);
});

test("filters each triangle by its own radius", () => {
  // One array holding a uniform radius must equal the scalar, and a triangle
  // whose own radius differs must match a whole mesh filtered at that radius.
  const f: IFixture = fixture();
  const sheet: IPatch = patch(f, { owner: "a", nu: 4, nv: 4, at: plane([0, 0, 0], 40, 40), mole: ONE });
  const authored: IAuthored = { seed: 1, moles: { count: 40, diameterMm: 4, contrast: 1 } };
  const narrow: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored, 0.1));
  const wide: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored, 1.5));
  const radii: number[] = Array.from({ length: sheet.triangleCount }, (_: unknown, t: number): number => (t % 2 === 0 ? 0.1 : 1.5));
  const mixed: IHumanSkinMarks = prepareHumanSkinMarks(input(f, authored, radii));
  let differing: number = 0;
  for (let i: number = 0; i < 60; ++i)
    for (let j: number = 0; j < 60; ++j) {
      const [s, t]: [number, number] = [(i + 0.5) / 60, (j + 0.5) / 60];
      const expected: number = cover(locate(sheet, s, t)[0] % 2 === 0 ? narrow : wide, sheet, s, t)[1];
      assert.equal(cover(mixed, sheet, s, t)[1], expected);
      if (cover(narrow, sheet, s, t)[1] !== cover(wide, sheet, s, t)[1]) ++differing;
    }
  assert.ok(differing > 100);
});

test("a placed field after 256 empty fields keeps its colour, relief and filter", () => {
  const f = fixture();
  patch(f, { owner: "a", nu: 1, nv: 1, at: plane([0, 0, 0], 10, 10), freckle: ONE });
  const filter = Float64Array.of(0.25, 0.125);
  const fields = Array.from({ length: 256 }, (_, i) =>
    plain(String(i), i, f.freckle, 0, { type: "placed", marks: [] }, 2, 0.125));
  fields.push({
    ...plain("last", 256, f.freckle, 0, {
      type: "placed", marks: [{ triangle: 0, weights: [0.5, 0.25, 0.25], diameterMm: 2 }],
    }, 2, 0.75),
    relief: 0.001,
  });
  const marks = prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...input(f, {}, filter), fields });
  const fixed = prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...input(f, {}, 0.25), fields });
  assert.equal(marks.retainedBytes, fixed.retainedBytes + filter.byteLength);
  assert.equal(marks.tables[256]!.count, 1);
  assert.equal(marks.raised![0], 1);
  filter.fill(100);
  assert.equal((marks.filterRadiusMm as Float64Array)[0], 0.25);
  const out = new Float64Array(fields.length);
  marks.sample(0, 0.5, 0.25, 0.25, out);
  assert.deepEqual(out.slice(0, 256), new Float64Array(256));
  assert.equal(out[256], 0.75);
});

test("Avoid unused triangle addresses and repeated areas for placed marks", (): void => {
  for (const count of [16, 32]) {
    const f = fixture();
    patch(f, { owner: "a", nu: count / 2, nv: 1, at: plane([0, 0, 0], 10, 10), freckle: ONE });
    const placed = { ...plain("spot", 0, f.freckle, 7, {
      type: "placed", marks: [{ triangle: 0, weights: [0.5, 0.25, 0.25], diameterMm: 1 }],
    }, 1, 1), irregularity: 0.2 };
    const ranked = plain("spots", 1, f.freckle, 7, { type: "ranked", count }, 1, 1);
    let addresses = 0;
    const source = { ...input(f, {}), coordinates: new Proxy(f.coordinates, {
      get(values, key) {
        if (key === "length") return values.length;
        ++addresses;
        return values[Number(key)];
      },
    }) };
    const one = prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: [placed] });
    const alone = addresses;
    const mixed = prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: [placed, ranked] });
    assert.ok(addresses > alone);
    assert.ok(sameTable(one.tables[0]!, mixed.tables[0]!));
    assert.ok(sameTable(mixed.tables[1]!, prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: [ranked] }).tables[0]!));
    assert.throws(() => prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: [{ ...placed, weights: [] }] }), RangeError);
    assert.ok(sameTable(one.tables[0]!, prepareHumanSkinMarksModule.prepareHumanSkinMarks({ ...source, fields: [placed] }).tables[0]!));
    let reads = 0;
    const order = Int32Array.from({ length: count }, (_, i) => i);
    const rest = new Proxy(Float64Array.from(f.positions), {
      get(values, key): number { ++reads; return values[Number(key)]!; },
    });
    const drawn = drawHumanSkinMarks({
      rest, order, corners: Int32Array.from(f.indices), triangles: order,
      slots: Uint8Array.from(f.indices, (_, i) => i % 3), key: Uint32Array.from({ length: 2 * count }, (_, i) => i),
    }, ranked, Float64Array.from(f.freckle));
    assert.equal(drawn.radius.length, count);
    // Six edge differences read twelve coordinates. Each placed point reads nine more.
    assert.deepEqual([alone, reads], [0, 12 * count + 9 * count]);
  }
});
