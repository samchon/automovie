import { nclose, throwsError } from "@automovie/config";
import { AutoMovieCoreMeshCrossingQuery } from "@automovie/core";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnderwearShell } from "../underwear/IUnderwearShell";
import type { IGarmentCoverageReport } from "./IGarmentCoverageReport";
import type { IGarmentCoverageRequirement } from "./IGarmentCoverageRequirement";
import type { IGarmentCoverageSpecification } from "./IGarmentCoverageSpecification";
import type { IGarmentInterval } from "./IGarmentInterval";
import type { IGarmentOpening } from "./IGarmentOpening";
import type { IGarmentRegionReport } from "./IGarmentRegionReport";
import type { IGarmentShellReport } from "./IGarmentShellReport";
import type { IGarmentWitness } from "./IGarmentWitness";
import { isGarmentWearerClosed } from "./isGarmentWearerClosed";
import { prepareGarmentCoverage } from "./prepareGarmentCoverage";
import { prepareGarmentWearerTopology } from "./prepareGarmentWearerTopology";

const COLUMNS: number = 32;
const RADIUS: number = 0.135;
/** One side of the 32-gon; a 1 cm row of quads has area 32 * CHORD / 100. */
const CHORD: number = 2 * RADIUS * Math.sin(Math.PI / COLUMNS);
/** Separation of a skin quad's plane and its layer's, lifted 2 mm radially at the quad's corners. */
const PLANE_GAP: number = 0.002 * Math.cos(Math.PI / COLUMNS);

function at(row: number, column: number): number {
  return row * COLUMNS + column % COLUMNS;
}

/** Lower skin triangle `(a, a + 32, b)` of a quad; the upper one follows it. */
function lower(row: number, column: number): number {
  return 2 * at(row, column);
}

/** Open tube with 1 cm rows from 0.40 m to 1.60 m, wound outward. */
function tube(): IAutoMovieGarmentWearer {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 120; ++row)
    for (let column: number = 0; column < COLUMNS; ++column) {
      const angle: number = (Math.PI * column) / 16;
      positions.push(RADIUS * Math.cos(angle), (40 + row) / 100, RADIUS * Math.sin(angle));
      if (row === 120) continue;
      const a: number = at(row, column);
      const b: number = at(row, column + 1);
      indices.push(a, a + COLUMNS, b, b, a + COLUMNS, b + COLUMNS);
    }
  return { positions, indices, joints: {} };
}

/**
 * Close the tube's last quad column on render copies of column 0 at
 * `3872 + row`, declared as one physical seam or left undeclared.
 */
function seam(wearer: IAutoMovieGarmentWearer, declared: boolean): IAutoMovieGarmentWearer {
  const positions: number[] = Array.from(wearer.positions);
  const indices: number[] = Array.from(wearer.indices);
  const first: number = positions.length / 3;
  const references: (number | null)[] = new Array<number | null>(first + 121).fill(null);
  for (let row: number = 0; row <= 120; ++row) {
    const v: number = 3 * at(row, 0);
    positions.push(positions[v]!, positions[v + 1]!, positions[v + 2]!);
    references[at(row, 0)] = row;
    references[first + row] = row;
    if (row === 120) continue;
    // The closing quad's lower triangle (a, a + 32, b) and upper (b, a + 32, b + 32).
    const t: number = 3 * lower(row, 31);
    indices[t + 2] = first + row;
    indices[t + 3] = first + row;
    indices[t + 5] = first + row + 1;
  }
  const sources: IAutoMovieMeshPhysicalSource[] = Array.from(
    { length: 121 },
    (_: unknown, id: number): IAutoMovieMeshPhysicalSource => ({ domain: "tube", id }),
  );
  return declared
    ? { ...wearer, positions, indices, physicalVertices: { sources, vertices: references } }
    : { ...wearer, positions, indices };
}

/** Anchor a point of a skin edge once, in ascending vertex order, and lift it radially. */
function anchor(
  shell: IUnderwearShell,
  welded: Map<string, number>,
  p: ArrayLike<number>,
  field: readonly number[],
  offset: number,
  weld: readonly number[] | null,
  first: number,
  second: number,
): number {
  const i: number = Math.min(weld?.[first] ?? first, weld?.[second] ?? second);
  const j: number = Math.max(weld?.[first] ?? first, weld?.[second] ?? second);
  const f: number = i === j ? 0 : field[i]! / (field[i]! - field[j]!);
  const key: string = `${i}/${j}/${f}`;
  const found: number | undefined = welded.get(key);
  if (found !== undefined) return found;
  const index: number = shell.sources.length;
  welded.set(key, index);
  shell.sources.push(i);
  shell.partners.push(j);
  shell.blends.push(f);
  const x: number = p[3 * i]! * (1 - f) + p[3 * j]! * f;
  const y: number = p[3 * i + 1]! * (1 - f) + p[3 * j + 1]! * f;
  const z: number = p[3 * i + 2]! * (1 - f) + p[3 * j + 2]! * f;
  const r: number = Math.hypot(x, z);
  shell.positions.push(x + (offset * x) / r, y, z + (offset * z) / r);
  shell.colors.push(1, 1, 1);
  return index;
}

/**
 * Cut the tube between heights, never crossing two cuts of one range in a
 * triangle. `weld` anchors each skin row at the row it names instead.
 */
function band(
  wearer: IAutoMovieGarmentWearer,
  name: string,
  ranges: readonly [number, number][],
  offset: number = 0.002,
  weld: readonly number[] | null = null,
): IUnderwearShell {
  const { positions: p, indices }: IAutoMovieGarmentWearer = wearer;
  const shell: IUnderwearShell = {
    name, positions: [], indices: [], colors: [], sources: [], partners: [], blends: [],
  };
  const welded: Map<string, number> = new Map();
  for (const [low, high] of ranges) {
    const field: number[] = [];
    for (let v: number = 0; v < p.length / 3; ++v)
      field.push(Math.min(p[3 * v + 1]! - low, high - p[3 * v + 1]!));
    for (let t: number = 0; t < indices.length; t += 3) {
      const corners: number[] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
      if (corners.every((v: number): boolean => field[v]! <= 0)) continue;
      const polygon: number[] = [];
      let prior: number = corners[2]!;
      for (const next of corners) {
        if (field[prior]! * field[next]! < 0)
          polygon.push(anchor(shell, welded, p, field, offset, weld, prior, next));
        if (field[next]! >= 0)
          polygon.push(anchor(shell, welded, p, field, offset, weld, next, next));
        prior = next;
      }
      for (let k: number = 2; k < polygon.length; ++k)
        shell.indices.push(polygon[0]!, polygon[k - 1]!, polygon[k]!);
    }
  }
  return shell;
}

function between(wearer: IAutoMovieGarmentWearer, low: number, high: number): number[] {
  const inside: number[] = [];
  for (let v: number = 0; v < wearer.positions.length / 3; ++v) {
    const y: number = wearer.positions[3 * v + 1]!;
    inside.push(Math.min(y - low, high - y));
  }
  return inside;
}

/** Ten rows of chest from 1.25 m to 1.35 m and of pelvis from 0.85 m to 0.95 m. */
function specify(wearer: IAutoMovieGarmentWearer): IGarmentCoverageSpecification {
  return {
    requirements: [
      { name: "chest", panels: ["top"], inside: between(wearer, 1.25, 1.35) },
      { name: "pelvis", panels: ["bottom"], inside: between(wearer, 0.85, 0.95) },
    ],
    standoff: { minimum: 0.0005, maximum: 0.005 },
  };
}

/** Layers reaching about 5 cm past both regions. */
function dress(wearer: IAutoMovieGarmentWearer): [IUnderwearShell, IUnderwearShell] {
  return [band(wearer, "top", [[1.195, 1.405]]), band(wearer, "bottom", [[0.795, 1.005]])];
}

function measure(
  wearer: IAutoMovieGarmentWearer,
  shells: readonly IUnderwearShell[],
  specification: IGarmentCoverageSpecification = specify(wearer),
): IGarmentCoverageReport {
  return prepareGarmentCoverage(wearer, shells, specification)(
    wearer.positions,
    shells.map((shell: IUnderwearShell): number[] => shell.positions),
  );
}

function region(report: IGarmentCoverageReport, name: string): IGarmentRegionReport {
  const found: IGarmentRegionReport | undefined = report.regions.find(
    (part: IGarmentRegionReport): boolean => part.name === name);
  assert.ok(found);
  return found;
}

function copy(shell: IUnderwearShell): IUnderwearShell {
  return {
    name: shell.name,
    positions: [...shell.positions],
    indices: [...shell.indices],
    colors: [...shell.colors],
    sources: [...shell.sources],
    partners: [...shell.partners],
    blends: [...shell.blends],
  };
}

function vertexOf(shell: IUnderwearShell, skin: number): number {
  const k: number = shell.sources.findIndex((source: number, i: number): boolean =>
    source === skin && shell.partners[i] === skin);
  assert.ok(k >= 0);
  return k;
}

/** Shell triangle whose corners are anchored at these skin vertices, in this order. */
function faceOf(shell: IUnderwearShell, corners: readonly number[]): number {
  for (let f: number = 0; f < shell.indices.length / 3; ++f)
    if (corners.every((skin: number, j: number): boolean => {
      const k: number = shell.indices[3 * f + j]!;
      return shell.sources[k] === skin && shell.partners[k] === skin;
    }))
      return f;
  throw new Error("No shell triangle on those skin corners.");
}

function close(interval: IGarmentInterval | null, value: number): boolean {
  return interval !== null &&
    nclose(interval.minimum, value, 1e-12) && nclose(interval.maximum, value, 1e-12);
}

function every(failures: readonly IGarmentWitness[], type: IGarmentWitness["type"]): boolean {
  return failures.every((failure: IGarmentWitness): boolean => failure.type === type);
}

function findings(shell: IGarmentShellReport): number[][] {
  return [shell.unbound, shell.detached, shell.sunken, shell.straddling, shell.reversed];
}

function all(count: number): number[] {
  return Array.from({ length: count }, (_: unknown, i: number): number => i);
}

/** Keep wearer vertices appended after the tube outside every region. */
function extend(
  specification: IGarmentCoverageSpecification,
  count: number,
): IGarmentCoverageSpecification {
  return {
    ...specification,
    requirements: specification.requirements.map(
      (requirement: IGarmentCoverageRequirement): IGarmentCoverageRequirement => ({
        ...requirement,
        inside: [...Array.from(requirement.inside), ...new Array<number>(count).fill(-1)],
      })),
  };
}

/** Outward unit direction of quad column 4, the normal of its chord plane. */
const MIDDLE: number = (Math.PI * 4.5) / 16;

/**
 * Append a box of skin wound outward around quad column 4, from the inner to
 * the outer distance along `MIDDLE`, `side` to either side of its middle and
 * `height` above and below 1.30 m. An open box leaves out its inner face.
 */
function enclose(
  base: IAutoMovieGarmentWearer,
  inner: number,
  outer: number,
  side: number = 0.008,
  height: number = 0.01,
  open: boolean = false,
): IAutoMovieGarmentWearer {
  const first: number = base.positions.length / 3;
  const positions: number[] = Array.from(base.positions);
  // Corner k takes bit 0 from the distance, bit 1 from the height and bit 2
  // from the side, a right-handed order.
  for (let k: number = 0; k < 8; ++k) {
    const r: number = k & 1 ? outer : inner;
    const s: number = k & 4 ? side : -side;
    positions.push(
      r * Math.cos(MIDDLE) - s * Math.sin(MIDDLE),
      k & 2 ? 1.3 + height : 1.3 - height,
      r * Math.sin(MIDDLE) + s * Math.cos(MIDDLE),
    );
  }
  const box: number[] = [
    ...open ? [] : [0, 4, 6, 0, 6, 2], 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
    2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
  ];
  return {
    ...base,
    positions,
    indices: [...Array.from(base.indices), ...box.map((k: number): number => first + k)],
  };
}

/** Close both ends of the tube with fans around their centres, wound outward. */
function cap(base: IAutoMovieGarmentWearer): IAutoMovieGarmentWearer {
  const first: number = base.positions.length / 3;
  const indices: number[] = Array.from(base.indices);
  for (let column: number = 0; column < COLUMNS; ++column)
    indices.push(
      first, at(0, column), at(0, column + 1),
      first + 1, at(120, column + 1), at(120, column),
    );
  return { ...base, positions: [...Array.from(base.positions), 0, 0.4, 0, 0, 1.6, 0], indices };
}

test("bound layers certify with exact area, gap and sampling evidence", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const report: IGarmentCoverageReport = measure(wearer, dress(wearer));
  assert.equal(report.success, true);
  for (const shell of report.shells) {
    assert.equal(shell.malformed, false);
    assert.deepEqual(findings(shell), [[], [], [], [], []]);
    // Every anchor point, on a row or a cut edge, is lifted 2 mm along the radial normal.
    assert.ok(close(shell.gap, 0.002));
    assert.ok(nclose(shell.distance!, 0.002, 1e-12));
  }
  for (const part of report.regions) {
    assert.equal(part.success, true);
    assert.equal(part.missing, false);
    assert.deepEqual(part.uncovered, []);
    assert.deepEqual(part.openings, []);
    assert.ok(nclose(part.requiredArea, 3.2 * CHORD, 1e-12));
    assert.ok(nclose(part.coveredArea, part.requiredArea, 1e-12));
    // Ten rows of 64 triangles, each sampled at its centroid.
    assert.equal(part.witnesses.count, 640);
    assert.equal(part.witnesses.covered, 640);
    assert.equal(part.witnesses.concealed, 0);
    assert.deepEqual(part.witnesses.failures, []);
    assert.ok(close(part.witnesses.gap, PLANE_GAP));
    assert.ok(nclose(part.witnesses.spacing, Math.hypot(0.01, CHORD), 1e-12));
  }
});

test("a slit between witness rows is an opening that only the anchors find", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const [top] = dress(wearer);
  // Witness centroids of the 0.90 m row sit at 0.9033 m and 0.9067 m, both covered.
  const bottom: IUnderwearShell = band(wearer, "bottom", [[0.795, 0.904], [0.906, 1.005]]);
  const pelvis: IGarmentRegionReport = region(measure(wearer, [top, bottom]), "pelvis");
  assert.equal(pelvis.success, false);
  assert.equal(pelvis.witnesses.covered, 640);
  assert.deepEqual(pelvis.witnesses.failures, []);
  assert.deepEqual(pelvis.uncovered, []);
  // Each cut crosses two triangles of each of 32 quads.
  assert.equal(pelvis.openings.length, 128);
  const depths: number[] = pelvis.openings.map((opening: IGarmentOpening): number => opening.inset);
  assert.equal(depths.filter((depth: number): boolean => nclose(depth, 0.046, 1e-12)).length, 64);
  assert.equal(depths.filter((depth: number): boolean => nclose(depth, 0.044, 1e-12)).length, 64);
  assert.ok(pelvis.openings.every((opening: IGarmentOpening): boolean =>
    opening.shell === 1 && !opening.border));
  assert.ok(nclose(pelvis.requiredArea - pelvis.coveredArea, 32 * CHORD * 0.002, 1e-12));
});

test("a missing triangle opens the panel at its edges and uncovers its witness", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(wearer);
  const face: number = faceOf(top, [at(90, 0), at(91, 0), at(90, 1)]);
  const holed: IUnderwearShell = {
    ...top,
    indices: top.indices.filter((_: number, i: number): boolean => Math.floor(i / 3) !== face),
  };
  const report: IGarmentCoverageReport = measure(wearer, [holed, bottom]);
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(report.success, false);
  assert.equal(chest.success, false);
  assert.deepEqual(chest.uncovered, []);
  // The three neighbours now end there, 5 cm inside the band at the 1.30 m row.
  assert.equal(chest.openings.length, 3);
  assert.ok(chest.openings.every((opening: IGarmentOpening): boolean =>
    opening.shell === 0 && nclose(opening.inset, 0.05, 1e-12)));
  assert.deepEqual(chest.witnesses.failures, [
    { triangle: lower(90, 0), type: "uncovered", distance: null },
  ]);
  assert.equal(region(report, "pelvis").success, true);
});

test("an absent or misnamed panel leaves its region missing", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(wearer);
  const absent: IGarmentCoverageReport = measure(wearer, [bottom]);
  const chest: IGarmentRegionReport = region(absent, "chest");
  assert.equal(absent.success, false);
  assert.equal(chest.missing, true);
  // Nine rows lie strictly inside the band.
  assert.equal(chest.uncovered.length, 288);
  assert.equal(chest.uncovered[0], at(86, 0));
  assert.equal(chest.witnesses.failures.length, 640);
  assert.ok(every(chest.witnesses.failures, "uncovered"));
  assert.equal(region(absent, "pelvis").success, true);

  const misnamed: IGarmentCoverageReport = measure(wearer, [{ ...top, name: "briefs" }, bottom]);
  const foreign: IGarmentRegionReport = region(misnamed, "chest");
  assert.equal(foreign.missing, true);
  assert.equal(foreign.witnesses.failures.length, 640);
  assert.ok(every(foreign.witnesses.failures, "foreign"));
  assert.ok(foreign.witnesses.failures.every((failure: IGarmentWitness): boolean =>
    nclose(failure.distance!, PLANE_GAP, 1e-12)));
});

test("anchor faults are listed in order, and a fault blocks the checks that depend on it", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(wearer);
  const shell: IUnderwearShell = copy(top);
  const outside: number = vertexOf(top, at(88, 0));
  shell.blends[outside] = 1.5;
  const skipping: number = vertexOf(top, at(88, 16));
  shell.partners[skipping] = at(90, 16);
  shell.blends[skipping] = 0.5;
  // Rebound to the far side of the body while its position stays.
  const rebound: number = vertexOf(top, at(92, 8));
  shell.sources[rebound] = at(92, 24);
  shell.partners[rebound] = at(92, 24);
  const stretched: number = faceOf(top, [at(96, 24), at(97, 24), at(96, 25)]);
  shell.indices[3 * stretched + 2] = vertexOf(top, at(100, 8));
  const flipped: number = faceOf(top, [at(92, 0), at(93, 0), at(92, 1)]);
  [shell.indices[3 * flipped + 1], shell.indices[3 * flipped + 2]] =
    [shell.indices[3 * flipped + 2]!, shell.indices[3 * flipped + 1]!];
  const around: number[] = [];
  for (let f: number = 0; f < shell.indices.length / 3; ++f)
    if (shell.indices.slice(3 * f, 3 * f + 3).includes(rebound)) around.push(f);
  assert.equal(around.length, 6);

  const report: IGarmentCoverageReport = measure(wearer, [shell, bottom]);
  const found: IGarmentShellReport = report.shells[0]!;
  assert.equal(found.malformed, false);
  assert.deepEqual(found.unbound, [outside, skipping].sort((a: number, b: number): number => a - b));
  assert.deepEqual(found.detached, [rebound]);
  assert.deepEqual(found.sunken, []);
  // Triangles touching an unbound vertex are not tested for holding.
  assert.deepEqual(found.straddling, [...around, stretched].sort((a: number, b: number): number => a - b));
  assert.deepEqual(found.reversed, [flipped]);
  assert.ok(found.distance! > 2 * RADIUS);
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(chest.success, false);
  assert.ok(chest.openings.length > 0);
  assert.equal(chest.witnesses.failures.length, 1);
  assert.equal(chest.witnesses.failures[0]!.triangle, lower(92, 0));
  assert.equal(chest.witnesses.failures[0]!.type, "reversed");
  assert.ok(nclose(chest.witnesses.failures[0]!.distance!, PLANE_GAP, 1e-12));
  assert.equal(report.success, false);
});

test("sunken, floating and inside-out layers fail placement and witnesses alike", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const [, bottom] = dress(wearer);
  const sunken: IUnderwearShell = band(wearer, "top", [[1.195, 1.405]], 0.0002);
  const floating: IUnderwearShell = band(wearer, "top", [[1.195, 1.405]], 0.02);
  const inverted: IUnderwearShell = copy(dress(wearer)[0]);
  for (let i: number = 0; i < inverted.indices.length; i += 3)
    [inverted.indices[i + 1], inverted.indices[i + 2]] =
      [inverted.indices[i + 2]!, inverted.indices[i + 1]!];

  const near: IGarmentCoverageReport = measure(wearer, [sunken, bottom]);
  assert.deepEqual(findings(near.shells[0]!), [[], [], all(sunken.sources.length), [], []]);
  assert.ok(close(near.shells[0]!.gap, 0.0002));
  const pressed: IGarmentRegionReport = region(near, "chest");
  assert.equal(pressed.witnesses.failures.length, 640);
  assert.ok(every(pressed.witnesses.failures, "tight"));
  assert.ok(pressed.witnesses.failures.every((failure: IGarmentWitness): boolean =>
    nclose(failure.distance!, 0.0002 * Math.cos(Math.PI / COLUMNS), 1e-12)));

  const far: IGarmentCoverageReport = measure(wearer, [floating, bottom]);
  assert.deepEqual(findings(far.shells[0]!), [[], all(floating.sources.length), [], [], []]);
  assert.ok(every(region(far, "chest").witnesses.failures, "uncovered"));
  assert.equal(region(far, "chest").witnesses.failures.length, 640);

  const inside: IGarmentCoverageReport = measure(wearer, [inverted, bottom]);
  assert.deepEqual(findings(inside.shells[0]!), [[], [], [], [], all(inverted.indices.length / 3)]);
  const turned: IGarmentRegionReport = region(inside, "chest");
  assert.equal(turned.uncovered.length, 288);
  assert.equal(turned.witnesses.failures.length, 640);
  assert.ok(every(turned.witnesses.failures, "reversed"));

  for (const report of [near, far, inside]) {
    assert.equal(region(report, "chest").success, false);
    assert.equal(region(report, "pelvis").success, true);
    assert.equal(report.success, false);
  }
});

test("skin in front of a layer fails while skin enclosing the sample does not", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const shells: IUnderwearShell[] = dress(base);
  // A flap 1 mm out from quad column 4 between 1.295 m and 1.305 m. Its
  // footprint holds the centroids of the upper 1.29 m and lower 1.30 m triangles.
  const first: number = base.positions.length / 3;
  const positions: number[] = Array.from(base.positions);
  const a0: number = (Math.PI * 4) / 16;
  const a1: number = (Math.PI * 5) / 16;
  const middle: number = (a0 + a1) / 2;
  for (const [s, y] of [[0.2, 1.295], [0.8, 1.295], [0.8, 1.305], [0.2, 1.305]] as const)
    positions.push(
      RADIUS * (Math.cos(a0) * (1 - s) + Math.cos(a1) * s) + 0.001 * Math.cos(middle),
      y,
      RADIUS * (Math.sin(a0) * (1 - s) + Math.sin(a1) * s) + 0.001 * Math.sin(middle),
    );
  const specification: IGarmentCoverageSpecification = specify(base);
  const extended: IGarmentCoverageSpecification = {
    ...specification,
    requirements: specification.requirements.map(
      (requirement: IGarmentCoverageRequirement): IGarmentCoverageRequirement => ({
        ...requirement,
        inside: [...Array.from(requirement.inside), -1, -1, -1, -1],
      })),
  };
  const [A, B, C, D] = [first, first + 1, first + 2, first + 3] as const;
  // Same corner pattern as the outward skin quads.
  const outward: number[] = [A, D, B, B, D, C];
  const inward: number[] = [A, B, D, B, C, D];
  const reports: IGarmentCoverageReport[] = [inward, outward].map(
    (flap: number[]): IGarmentCoverageReport => measure(
      { positions, indices: [...Array.from(base.indices), ...flap], joints: {} },
      shells,
      extended,
    ));
  const facing: IGarmentRegionReport = region(reports[0]!, "chest");
  assert.equal(facing.success, false);
  assert.deepEqual(
    facing.witnesses.failures.map((failure: IGarmentWitness): [number, string] =>
      [failure.triangle, failure.type]),
    [[lower(89, 4) + 1, "obstructed"], [lower(90, 4), "obstructed"]],
  );
  assert.ok(facing.witnesses.failures.every((failure: IGarmentWitness): boolean =>
    nclose(failure.distance!, 0.001, 1e-12)));
  const enclosing: IGarmentRegionReport = region(reports[1]!, "chest");
  assert.equal(enclosing.success, true);
  assert.equal(enclosing.witnesses.concealed, 2);
  assert.equal(enclosing.witnesses.covered, 638);
  assert.deepEqual(enclosing.witnesses.failures, []);
  // Both ends of the long flap fall outside every sampled height. The
  // triangles still cross the rays, including the original two samples.
  positions[3 * A + 1] = positions[3 * B + 1] = -1;
  positions[3 * C + 1] = positions[3 * D + 1] = 3;
  const crossing: IGarmentRegionReport = region(measure(
    { positions, indices: [...Array.from(base.indices), ...inward], joints: {} },
    shells,
    extended,
  ), "chest");
  for (const sample of facing.witnesses.failures)
    assert.ok(crossing.witnesses.failures.some((failure: IGarmentWitness): boolean =>
      failure.triangle === sample.triangle && failure.type === "obstructed"));
});

test("a layer inside other flesh is buried however far that flesh reaches", (): void => {
  // The open tube leaves enclosure to the averaged rays; capped, the
  // sample's own ray counts its winding exactly.
  const closed = (wearer: IAutoMovieGarmentWearer): boolean => isGarmentWearerClosed(
    prepareGarmentWearerTopology(wearer.positions, wearer.indices, wearer.physicalVertices));
  for (const [base, capped] of [[tube(), false], [cap(tube()), true]] as const) {
    assert.equal(closed(enclose(base, 0.12, 0.16)), capped);
    assert.equal(closed(enclose(base, 0.16, 0.19, 0.008, 0.01, true)), false);
    const shells: IUnderwearShell[] = dress(base);
    const chest = (wearer: IAutoMovieGarmentWearer): IGarmentRegionReport => {
      const report: IGarmentCoverageReport = measure(wearer, shells, extend(
        specify(base), (wearer.positions.length - base.positions.length) / 3));
      assert.equal(region(report, "pelvis").success, true);
      return region(report, "chest");
    };
    // The box holds the four samples of quad column 4 at the 1.29 m and
    // 1.30 m rows and their layer. Its far wall is 2.6 cm out, beyond every
    // segment. A smaller box inside it, entered past the layer, leaves the
    // samples in the larger one.
    const around: IAutoMovieGarmentWearer = enclose(base, 0.12, 0.16);
    for (const wearer of [around, enclose(around, 0.145, 0.15, 0.006, 0.008)]) {
      const buried: IGarmentRegionReport = chest(wearer);
      assert.equal(buried.success, false);
      assert.deepEqual(
        buried.witnesses.failures.map((failure: IGarmentWitness): [number, string] =>
          [failure.triangle, failure.type]),
        [lower(89, 4), lower(89, 4) + 1, lower(90, 4), lower(90, 4) + 1].map(
          (triangle: number): [number, string] => [triangle, "buried"]),
      );
      assert.ok(buried.witnesses.failures.every((failure: IGarmentWitness): boolean =>
        nclose(failure.distance!, PLANE_GAP, 1e-12)));
      assert.equal(buried.witnesses.covered, 636);
    }

    // Flesh ending between the skin and the layer hides those samples
    // without holding the layer.
    const thin: IGarmentRegionReport = chest(enclose(base, 0.12, 0.1355));
    assert.equal(thin.success, true);
    assert.equal(thin.witnesses.concealed, 4);
    assert.equal(thin.witnesses.covered, 636);
    // Flesh beyond the layer is entered, not left. A cup open toward the
    // samples encloses nothing, although their rays leave it through its
    // inner side.
    for (const wearer of [enclose(base, 0.14, 0.17), enclose(base, 0.16, 0.19, 0.008, 0.01, true)]) {
      const clear: IGarmentRegionReport = chest(wearer);
      assert.equal(clear.success, true);
      assert.equal(clear.witnesses.covered, 640);
      assert.ok(close(clear.witnesses.gap, PLANE_GAP));
    }
  }
});

test("a listed panel in front of a sample covers it only from its inner side and turned with its own skin", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(base);
  // A skin flap 3 mm out from quad column 4 between 1.295 m and 1.305 m faces
  // the tube, like the facing flap above.
  const first: number = base.positions.length / 3;
  const positions: number[] = Array.from(base.positions);
  const a0: number = (Math.PI * 4) / 16;
  const a1: number = (Math.PI * 5) / 16;
  for (const [s, y] of [[0.2, 1.295], [0.8, 1.295], [0.8, 1.305], [0.2, 1.305]] as const)
    positions.push(
      RADIUS * (Math.cos(a0) * (1 - s) + Math.cos(a1) * s) + 0.003 * Math.cos(MIDDLE),
      y,
      RADIUS * (Math.sin(a0) * (1 - s) + Math.sin(a1) * s) + 0.003 * Math.sin(MIDDLE),
    );
  const wearer: IAutoMovieGarmentWearer = {
    positions,
    indices: [...Array.from(base.indices), first, first + 1, first + 3, first + 1, first + 2, first + 3],
    joints: {},
  };
  const specification: IGarmentCoverageSpecification = extend(specify(base), 4);
  /** Another "top" panel on the flap, 2 mm toward the tube and so 1 mm from the samples. */
  function patch(indices: number[]): IUnderwearShell {
    const corners: number[] = all(4).map((k: number): number => first + k);
    return {
      name: "top",
      positions: corners.flatMap((v: number): number[] => [
        positions[3 * v]! - 0.002 * Math.cos(MIDDLE),
        positions[3 * v + 1]!,
        positions[3 * v + 2]! - 0.002 * Math.sin(MIDDLE),
      ]),
      indices,
      colors: new Array<number>(12).fill(1),
      sources: corners,
      partners: corners,
      blends: [0, 0, 0, 0],
    };
  }
  // Wound as the flap, the panel faces away from the flap's skin and shows the
  // samples its outer side, so they lie outside that part of the layer.
  const crossing: IGarmentCoverageReport =
    measure(wearer, [top, bottom, patch([0, 1, 3, 1, 2, 3])], specification);
  assert.deepEqual(findings(crossing.shells[2]!), [[], [], [], [], []]);
  assert.ok(close(crossing.shells[2]!.gap, 0.002));
  // Wound against the flap, the panel is inside out where it is anchored,
  // although the samples meet its inner side.
  const turned: IGarmentCoverageReport =
    measure(wearer, [top, bottom, patch([0, 3, 1, 1, 3, 2])], specification);
  assert.deepEqual(findings(turned.shells[2]!), [[], [], [], [], [0, 1]]);
  for (const [report, type] of [[crossing, "crossed"], [turned, "reversed"]] as const) {
    const chest: IGarmentRegionReport = region(report, "chest");
    assert.equal(report.success, false);
    assert.equal(chest.success, false);
    assert.deepEqual(
      chest.witnesses.failures.map((failure: IGarmentWitness): [number, string] =>
        [failure.triangle, failure.type]),
      [[lower(89, 4) + 1, type], [lower(90, 4), type]],
    );
    assert.ok(chest.witnesses.failures.every((failure: IGarmentWitness): boolean =>
      nclose(failure.distance!, 0.001, 1e-12)));
    assert.equal(region(report, "pelvis").success, true);
  }
});

test("a shell crossing itself in a crease fails the samples that meet the other wall's layer first", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(base);
  const first: number = base.positions.length / 3;
  const a0: number = (Math.PI * 4) / 16;
  const a1: number = (Math.PI * 5) / 16;
  const specification: IGarmentCoverageSpecification = extend(specify(base), 4);
  // A skin flap faces quad column 4 between 1.295 m and 1.305 m, leaning from
  // `far` out at a fifth of the chord to 2 mm less at four fifths. The "top"
  // shell continues onto the flap 2 mm toward the tube, so its two walls
  // cross where the flap stands 2 mm beyond the tube's layer.
  const crease = (far: number): [IGarmentCoverageReport, number] => {
    const positions: number[] = Array.from(base.positions);
    for (const [s, y] of [[0.2, 1.295], [0.8, 1.295], [0.8, 1.305], [0.2, 1.305]] as const) {
      const out: number = far - (0.002 * (s - 0.2)) / 0.6;
      positions.push(
        RADIUS * (Math.cos(a0) * (1 - s) + Math.cos(a1) * s) + out * Math.cos(MIDDLE),
        y,
        RADIUS * (Math.sin(a0) * (1 - s) + Math.sin(a1) * s) + out * Math.sin(MIDDLE),
      );
    }
    const shell: IUnderwearShell = copy(top);
    const k: number = shell.sources.length;
    for (let v: number = first; v < first + 4; ++v) {
      shell.positions.push(
        positions[3 * v]! - 0.002 * Math.cos(MIDDLE),
        positions[3 * v + 1]!,
        positions[3 * v + 2]! - 0.002 * Math.sin(MIDDLE),
      );
      shell.colors.push(1, 1, 1);
      shell.sources.push(v);
      shell.partners.push(v);
      shell.blends.push(0);
    }
    shell.indices.push(k, k + 1, k + 3, k + 1, k + 2, k + 3);
    const crossings: number = AutoMovieCoreMeshCrossingQuery.prepareSelf({
      positions: shell.positions, indices: shell.indices, normals: null, uvs: null, skin: null,
    })(shell.positions).crossings.length;
    const wearer: IAutoMovieGarmentWearer = {
      positions,
      indices: [...Array.from(base.indices), first, first + 1, first + 3, first + 1, first + 2, first + 3],
      joints: {},
    };
    return [measure(wearer, [shell, bottom], specification), crossings];
  };

  // The flap's layer runs from 3 mm to 1 mm off the tube and pierces the
  // tube's layer at mid-chord. The sample at two thirds of the chord meets
  // the flap's layer first, 13/9 mm out; the one at a third meets its own
  // layer first and is covered.
  const [crossed, pairs] = crease(0.005);
  assert.ok(pairs > 0);
  assert.deepEqual(findings(crossed.shells[0]!), [[], [], [], [], []]);
  const chest: IGarmentRegionReport = region(crossed, "chest");
  assert.equal(crossed.success, false);
  assert.equal(chest.success, false);
  assert.deepEqual(
    chest.witnesses.failures.map((failure: IGarmentWitness): [number, string] =>
      [failure.triangle, failure.type]),
    [[lower(89, 4) + 1, "crossed"]],
  );
  assert.ok(nclose(chest.witnesses.failures[0]!.distance!, 0.013 / 9, 1e-12));
  assert.equal(chest.witnesses.covered, 639);
  assert.ok(close(chest.witnesses.gap, PLANE_GAP));
  assert.equal(region(crossed, "pelvis").success, true);

  // 1.5 mm farther out, the flap's layer clears the tube's layer.
  const [clear, none] = crease(0.0065);
  assert.equal(none, 0);
  assert.equal(clear.success, true);
  assert.equal(region(clear, "chest").witnesses.covered, 640);
  assert.ok(close(region(clear, "chest").witnesses.gap, PLANE_GAP));
});

test("a sampled triangle turned against the smooth skin normal has no outward direction", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const indices: number[] = Array.from(base.indices);
  const t: number = 3 * lower(90, 8);
  [indices[t + 1], indices[t + 2]] = [indices[t + 2]!, indices[t + 1]!];
  const wearer: IAutoMovieGarmentWearer = { ...base, indices };
  const report: IGarmentCoverageReport = measure(wearer, dress(wearer));
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(report.success, false);
  assert.equal(chest.success, false);
  // Its wound normal points into the tube, where an open segment would
  // report the skin uncovered.
  assert.deepEqual(chest.witnesses.failures, [
    { triangle: lower(90, 8), type: "unresolved", distance: null },
  ]);
  assert.equal(chest.witnesses.covered, 639);
  // The layer copies that winding, so its three edges there no longer pair.
  assert.equal(chest.openings.length, 3);
  assert.ok(chest.openings.every((opening: IGarmentOpening): boolean =>
    !opening.border && nclose(opening.inset, 0.05, 1e-12)));
  assert.equal(region(report, "pelvis").success, true);
});

test("an open body boundary inside a region cannot be certified", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const shell: IUnderwearShell = band(wearer, "bottom", [[0.39, 0.505]]);
  const report: IGarmentCoverageReport = measure(wearer, [shell], {
    requirements: [{
      name: "hem",
      panels: ["bottom"],
      inside: between(wearer, 0.39, 0.45),
    }],
    standoff: { minimum: 0.0005, maximum: 0.005 },
  });
  const hem: IGarmentRegionReport = region(report, "hem");
  assert.equal(hem.success, false);
  assert.deepEqual(hem.uncovered, []);
  assert.deepEqual(hem.witnesses.failures, []);
  // The layer ends with the skin along all 32 bottom edges, 1 cm inside.
  assert.equal(hem.openings.length, 32);
  assert.ok(hem.openings.every((opening: IGarmentOpening): boolean =>
    opening.border && nclose(opening.inset, 0.01, 1e-12)));
});

test("a declared seam joins render copies while undeclared contact stays open", (): void => {
  const declared: IAutoMovieGarmentWearer = seam(tube(), true);
  const first: number = 121 * COLUMNS;
  const weld: number[] = all(first + 121).map((v: number): number => v < first ? v : at(v - first, 0));
  function cover(wearer: IAutoMovieGarmentWearer, joined: readonly number[] | null): IGarmentCoverageReport {
    return measure(wearer, [
      band(wearer, "top", [[1.195, 1.405]], 0.002, joined),
      band(wearer, "bottom", [[0.795, 1.005]], 0.002, joined),
    ]);
  }
  const joined: IGarmentCoverageReport = cover(declared, weld);
  assert.equal(joined.success, true);
  // Changing pose can split a declared seam even with the same topology.
  // Preserve Core's nanometre grid for subcell roundoff in the posed rows.
  const panels: IUnderwearShell[] = [
    band(declared, "top", [[1.195, 1.405]], 0.002, weld),
    band(declared, "bottom", [[0.795, 1.005]], 0.002, weld),
  ];
  const check = prepareGarmentCoverage(declared, panels, specify(declared));
  const layers: number[][] = panels.map((panel: IUnderwearShell): number[] => panel.positions);
  const posed: number[] = Array.from(declared.positions);
  posed[3 * (first + 90)]! += 1e-12;
  assert.equal(check(posed, layers).success, true);
  posed[3 * (first + 90)]! += 0.0001;
  assert.ok(throwsError(() => check(posed, layers), "aliases disagree"));
  for (const shell of joined.shells) assert.ok(close(shell.gap, 0.002));
  for (const part of joined.regions) {
    assert.ok(nclose(part.requiredArea, 3.2 * CHORD, 1e-12));
    assert.ok(nclose(part.coveredArea, part.requiredArea, 1e-12));
    assert.equal(part.witnesses.covered, 640);
  }

  // A layer anchored on each copy apart ends along the closing column on both
  // sides, 1 cm to 5 cm inside the chest. Only an undeclared seam is a body border.
  const depths: number[] = [0.01, 0.02, 0.03, 0.04, 0.05].flatMap(
    (depth: number): number[] => [depth, depth, depth, depth]);
  for (const [wearer, border] of [[declared, false], [seam(tube(), false), true]] as const) {
    const report: IGarmentCoverageReport = cover(wearer, null);
    const chest: IGarmentRegionReport = region(report, "chest");
    assert.equal(report.success, false);
    assert.deepEqual(chest.uncovered, []);
    assert.equal(chest.witnesses.covered, 640);
    assert.ok(nclose(chest.coveredArea, chest.requiredArea, 1e-12));
    const found: number[] = chest.openings
      .map((opening: IGarmentOpening): number => opening.inset)
      .sort((a: number, b: number): number => a - b);
    assert.equal(found.length, depths.length);
    assert.ok(found.every((depth: number, i: number): boolean => nclose(depth, depths[i]!, 1e-12)));
    assert.ok(chest.openings.every((opening: IGarmentOpening): boolean => opening.border === border));
  }

  // Malformed seam tables are refused rather than joining unrelated points.
  const table: IAutoMovieMeshPhysicalVertices = declared.physicalVertices!;
  const moved: number[] = Array.from(declared.positions);
  moved[3 * first]! += 0.001;
  const refusals: [IAutoMovieGarmentWearer, string][] = [
    [{ ...declared, physicalVertices: { ...table, sources: [{ domain: " ", id: 0 }, ...table.sources.slice(1)] } }, "seam source"],
    [{ ...declared, physicalVertices: { ...table, sources: [{ domain: "tube", id: NaN }, ...table.sources.slice(1)] } }, "seam source"],
    [{ ...declared, physicalVertices: { ...table, vertices: table.vertices.map(
      (reference: number | null): number | null => reference === 0 ? 0.5 : reference) } }, "seam reference"],
    [{ ...declared, positions: moved }, "aliases disagree"],
  ];
  for (const [wearer, message] of refusals)
    assert.ok(throwsError(() => prepareGarmentCoverage(wearer, [], specify(declared)), message), message);
});

test("one preparation measures moving poses and exposes a stale layer", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const [top, bottom] = dress(base);
  let reads: number = 0;
  const wearer: IAutoMovieGarmentWearer = {
    positions: base.positions,
    joints: {},
    get indices(): ArrayLike<number> {
      ++reads;
      return base.indices;
    },
  };
  const counted: IUnderwearShell = {
    ...top,
    get sources(): number[] {
      ++reads;
      return top.sources;
    },
  };
  const read: ReturnType<typeof prepareGarmentCoverage> =
    prepareGarmentCoverage(wearer, [counted, bottom], specify(base));
  assert.equal(reads, 2);
  /** Quarter turn about +Y and a translation, applied to flat triples. */
  function turn(values: ArrayLike<number>): number[] {
    const out: number[] = [];
    for (let i: number = 0; i < values.length; i += 3)
      out.push(values[i + 2]! + 0.1, values[i + 1]! + 0.2, -values[i]! - 0.3);
    return out;
  }
  const rest: IGarmentCoverageReport = read(base.positions, [top.positions, bottom.positions]);
  const moved: IGarmentCoverageReport = read(
    turn(base.positions), [turn(top.positions), turn(bottom.positions)]);
  const stale: IGarmentCoverageReport = read(
    Array.from(base.positions, (value: number, i: number): number => i % 3 === 0 ? value + 0.01 : value),
    [top.positions, bottom.positions],
  );
  assert.equal(reads, 2);
  assert.equal(rest.success, true);
  assert.equal(moved.success, true);
  rest.regions.forEach((part: IGarmentRegionReport, i: number): void => {
    const next: IGarmentRegionReport = moved.regions[i]!;
    assert.ok(nclose(next.requiredArea, part.requiredArea, 1e-12));
    assert.ok(nclose(next.coveredArea, part.coveredArea, 1e-12));
    assert.equal(next.witnesses.covered, part.witnesses.covered);
    assert.ok(close(next.witnesses.gap, PLANE_GAP));
  });
  rest.shells.forEach((shell: IGarmentShellReport, i: number): void => {
    assert.ok(close(moved.shells[i]!.gap, 0.002));
    // Every vertex keeps its rest position while its anchor moves 1 cm.
    assert.equal(stale.shells[i]!.detached.length, [top, bottom][i]!.sources.length);
    assert.deepEqual(findings(shell), [[], [], [], [], []]);
  });
  assert.equal(stale.success, false);
});

test("malformed inputs are refused or reported, never certified", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const shells: IUnderwearShell[] = dress(wearer);
  const specification: IGarmentCoverageSpecification = specify(wearer);
  const chest: IGarmentCoverageRequirement | undefined = specification.requirements[0];
  assert.ok(throwsError(() => prepareGarmentCoverage(wearer, shells, {
    ...specification, requirements: [{ ...chest!, inside: [0, 1] }],
  }), "one inset per wearer vertex"));
  const nonfinite: number[] = Array.from(chest!.inside);
  nonfinite[7] = NaN;
  assert.ok(throwsError(() => prepareGarmentCoverage(wearer, shells, {
    ...specification, requirements: [{ ...chest!, inside: nonfinite }],
  }), "nonfinite inset"));
  for (const standoff of [
    { minimum: 0.005, maximum: 0.005 },
    { minimum: -0.001, maximum: 0.005 },
    { minimum: NaN, maximum: 0.005 },
    { minimum: 0, maximum: Infinity },
  ])
    assert.ok(throwsError(() => prepareGarmentCoverage(wearer, shells, { ...specification, standoff }), "standoff"));
  assert.ok(throwsError(() => prepareGarmentCoverage({
    ...wearer, indices: [0, 1, wearer.positions.length / 3],
  }, shells, specification), "out of range"));

  const read: ReturnType<typeof prepareGarmentCoverage> =
    prepareGarmentCoverage(wearer, shells, specification);
  const layers: number[][] = shells.map((shell: IUnderwearShell): number[] => shell.positions);
  assert.ok(throwsError(() => read(Array.from(wearer.positions).slice(3), layers), "vertex count"));
  const infinite: number[] = Array.from(wearer.positions);
  infinite[4] = Infinity;
  assert.ok(throwsError(() => read(infinite, layers), "Nonfinite"));
  assert.ok(throwsError(() => read(wearer.positions, layers.slice(1)), "per prepared shell"));

  // A broken layer in one pose fails that shell and its region only.
  const broken: number[] = [...layers[0]!];
  broken[5] = NaN;
  const posed: IGarmentCoverageReport = read(wearer.positions, [broken, layers[1]!]);
  const unusable: IGarmentShellReport = {
    name: "top", malformed: true, unbound: [], detached: [], sunken: [],
    straddling: [], reversed: [], gap: null, distance: null,
  };
  assert.deepEqual(posed.shells[0], unusable);
  assert.equal(region(posed, "chest").success, false);
  assert.ok(every(region(posed, "chest").witnesses.failures, "uncovered"));
  assert.equal(region(posed, "pelvis").success, true);
  assert.equal(posed.success, false);

  // Short anchor lists make a shell unusable in every pose.
  const truncated: IUnderwearShell = { ...shells[0]!, blends: shells[0]!.blends.slice(1) };
  const prepared: IGarmentCoverageReport = measure(wearer, [truncated, shells[1]!], specification);
  assert.deepEqual(prepared.shells[0], unusable);
  assert.equal(region(prepared, "chest").missing, false);
  assert.equal(region(prepared, "chest").uncovered.length, 288);
  assert.equal(prepared.success, false);
});
