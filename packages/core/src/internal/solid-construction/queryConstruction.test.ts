import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstruction,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionSource,
  IAutoMovieGeometryError,
  IAutoMovieLoftContract,
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreViewLoft } from "../../geometry/loft/AutoMovieCoreViewLoft";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { ring } from "../loft/engineLoftChain/ring";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import { ConstructionChecks } from "../test/engine/construction/ConstructionChecks";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import type { IConstructionSectionSample } from "./IConstructionSectionSample";
import type { IConstructionJetSample } from "./IConstructionJetSample";
import type { IConstructionPointSample } from "./IConstructionPointSample";
import type { IRealizeConstructionProps } from "./IRealizeConstructionProps";
import type { IConstructionOutput } from "./IConstructionOutput";
import type { IConstructionQuery } from "./IConstructionQuery";
import type { IConstructionVertex } from "./IConstructionVertex";
import type { IRealizationProfile } from "./IRealizationProfile";
import { createConstructionRealizationProfile } from "./createConstructionRealizationProfile";
import { partConstructionViews } from "./partConstructionViews";
import { prepareConstructionBoundary } from "./prepareConstructionBoundary";
import { queryConstruction } from "./queryConstruction";
import { realizeConstruction } from "./realizeConstruction";

// Both routes must copy the same binary64 values. Zero tolerance also covers
// signed zero. The geometric checks below have separate physical error bounds.
function exactRow(actual: readonly number[], expected: readonly number[]): void {
  const errors: string[] = ConstructionChecks.identical(actual, expected);
  assert.equal(errors.length, 0, errors[0]);
}

function exactRows(actual: readonly number[][], expected: readonly number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, row] of expected.entries()) exactRow(actual[i]!, row);
}

function exactJet(actual: IAutoMovieSolidSurface.IJet, expected: IAutoMovieSolidSurface.IJet): void {
  assert.deepEqual(new Set(Object.keys(actual)), new Set(Object.keys(expected)));
  for (const field of ["p", "u", "v", "uu", "uv", "vv"] as const)
    exactRow(actual[field], expected[field]);
}

function exactSample<T>(
  actual: IAutoMovieResult<T, IAutoMovieGeometryError, null>,
  expected: IAutoMovieResult<T, IAutoMovieGeometryError, null>,
  compare: (a: T, b: T) => void,
): void {
  assert.ok(actual.success && expected.success);
  const { value: a, ...reported } = actual;
  const { value: b, ...reference } = expected;
  assert.deepEqual(reported, reference);
  compare(a, b);
}

function exactMesh(
  actual: IAutoMovieConstructionRealization.IMesh | null | undefined,
  expected: IAutoMovieConstructionRealization.IMesh | null,
): void {
  assert.ok(actual && expected);
  const { positions, coordinates, ...topology } = actual;
  const { positions: points, coordinates: charts, ...reference } = expected;
  assert.deepEqual(topology, reference);
  exactRow(positions, points);
  exactRow(coordinates, charts);
}

function exactBoundary(
  actual: IAutoMovieSolidBody.IPublished,
  expected: IAutoMovieSolidBody.IPublished,
): void {
  function cycles(
    a: IAutoMovieSolidBody.IPublishedFaceCycle[],
    b: IAutoMovieSolidBody.IPublishedFaceCycle[],
  ): void {
    assert.equal(a.length, b.length);
    for (const [i, cycle] of b.entries()) {
      const { chart, ...loop } = a[i]!;
      const { chart: expectedChart, ...reference } = cycle;
      assert.deepEqual(loop, reference);
      exactRows(chart, expectedChart);
    }
  }
  assert.deepEqual(new Set(Object.keys(actual)), new Set(Object.keys(expected)));
  assert.equal(actual.name, expected.name);
  assert.equal(actual.points.length, expected.points.length);
  for (const [i, point] of expected.points.entries()) {
    const { chart, ...owner } = actual.points[i]!;
    const { chart: expectedChart, ...reference } = point;
    assert.deepEqual(owner, reference);
    exactRow(chart, expectedChart);
  }
  assert.equal(actual.faces.length, expected.faces.length);
  for (const [i, face] of expected.faces.entries()) {
    const other: IAutoMovieSolidBody.IPublishedFace = actual.faces[i]!;
    assert.deepEqual(new Set(Object.keys(other)), new Set(Object.keys(face)));
    assert.equal(other.chain, face.chain);
    assert.equal(other.inverted, face.inverted);
    cycles(other.cycles, face.cycles);
    if (face.domainLoops === undefined) assert.equal(other.domainLoops, undefined);
    else {
      assert.ok(other.domainLoops);
      cycles(other.domainLoops, face.domainLoops);
    }
    if (face.grid === undefined) assert.equal(other.grid, undefined);
    else {
      assert.ok(other.grid);
      assert.deepEqual(new Set(Object.keys(other.grid)), new Set(Object.keys(face.grid)));
      exactRow(other.grid.stations, face.grid.stations);
      exactRow(other.grid.phases, face.grid.phases);
    }
  }
}

function cylinder(): IAutoMovieViewPart {
  const part: ReturnType<typeof partConstructionViews> = partConstructionViews(
    ConstructionShapes.cylinder("column", ConstructionShapes.DOWN, 0.02, 0.1),
  );
  assert.ok(part.success);
  return part.value;
}

const source: IAutoMovieConstructionSource = {
  type: "source", name: "column", source: "chart",
};
const construction: IAutoMovieConstruction = { name: "column test", root: source };
const samples: readonly [IConstructionSectionSample, IConstructionJetSample, IConstructionPointSample] = [
  { source, type: "section", station: 40, phases: [0, Math.PI / 2, Math.PI] },
  { source, type: "jet", station: 40, phase: 0 },
  { source, type: "point", station: 40, phase: 0 },
] as const;

test("trim knots retain each cylinder position from a borrowed point buffer", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  const original: IAutoMovieSolidSurface | null = loft.surface;
  assert.ok(original);
  const scratch: AutoMovieVector3Tuple = [0, 0, 0];
  const surface: IAutoMovieSolidSurface = {
    ...original,
    point(u: number, v: number): ReturnType<typeof solidSurfacePoint> {
      const sample: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(original!, u, v);
      if (!sample.success) return sample;
      [scratch[0], scratch[1], scratch[2]] = sample.value;
      return { ...sample, value: scratch };
    },
  };
  const guesses: { station: number; phase: number }[] = Array.from(
    { length: 8 }, (_: unknown, i: number) => ({
      station: 0.05 + 0.01 * Math.sin(i * Math.PI / 4),
      phase: 0.4 * Math.cos(i * Math.PI / 4),
    }),
  );
  const cut: IAutoMovieConstruction = {
    name: "cut",
    root: {
      type: "trim", name: "opening", host: source, face: "column", guesses,
      landmarks: guesses.map(({ station, phase }) => ({
        x: 0.02 * Math.cos(phase), y: 0.02 * Math.sin(phase), z: -station,
      })),
    },
  };
  const result: ReturnType<typeof realizeConstruction> = realizeConstruction(cut, {
    chord: 0.001, sources: new Map([["chart", part]]),
    lofts: new Map([[part, { ...loft, surface }]]),
  });
  assert.deepEqual(result.diagnostics, []);
  assert.ok(result.mesh);
  const { coordinates, positions } = result.mesh;
  const hole: IAutoMovieSolidBody.IPublishedFaceCycle | undefined =
    result.body.faces[0]!.cycles.find((cycle) => cycle.kind === "hole");
  assert.ok(hole);
  assert.equal(hole.points.length, 128); // Eight landmarks at sixteen samples each.
  // Only the opening precedes this cylinder's skin. The error budget is
  // sixteen binary64 roundoffs at the 0.1 m scale for trig and mm conversion.
  for (let i: number = 0; i < 3 * hole.points.length; i += 3) {
    const phase: number = coordinates[i + 2]!;
    assert.ok(Math.hypot(
      positions[i]! - 0.02 * Math.cos(phase),
      positions[i + 1]! - 0.02 * Math.sin(phase),
      positions[i + 2]! + coordinates[i + 1]! / 1000,
    ) <= 16 * Number.EPSILON * 0.1);
  }
});

test("requesting both boundary and mesh reads each face name as often as a mesh alone", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(loft.surface);
  const name: string = loft.surface.name;
  let reads: number = 0;
  const surface: IAutoMovieSolidSurface = {
    ...loft.surface,
    get name(): string { ++reads; return name; },
  };
  const props: IRealizeConstructionProps = {
    chord: 0.001, sources: new Map([["chart", part]]),
    lofts: new Map([[part, { ...loft, surface }]]),
  };
  const direct: IConstructionOutput = queryConstruction(construction, props, {
    samples: [], body: ["mesh"],
  });
  const baseline: number = reads;
  assert.ok(baseline > 0 && direct.realization?.mesh);
  reads = 0;
  const combined: IConstructionOutput = queryConstruction(construction, props, {
    samples: [], body: ["boundary", "mesh", "boundary"],
  });
  assert.ok(combined.boundary && combined.realization?.mesh);
  assert.equal(reads, baseline);
  exactBoundary(combined.boundary.body, direct.realization.body);
  exactMesh(combined.realization.mesh, direct.realization.mesh);
});

test("a supplied cylinder point reader reports every grid probe even at matching ring phases", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(loft.chain && loft.surface?.point);
  const point: NonNullable<IAutoMovieSolidSurface["point"]> = loft.surface.point;
  const warning: IAutoMovieGeometryError = {
    ...refuseGeometry("surface", "grid reading").errors[0]!, severity: "warning",
  };
  // The cylinder is straight. No axial bisection can add a station. The 48
  // requested phases all coincide with the ring probes.
  const phases: number = 48;
  const expected: number = phases * loft.chain.layers.length;
  for (const surface of [{ ...loft.surface }, loft.surface]) {
    let gets: number = 0;
    const read: typeof point = (u, v) => ({
      ...point(u, v), warnings: [{ ...warning, value: [u, v] }],
    });
    Object.defineProperty(surface, "point", {
      get(): typeof point { ++gets; return read; },
    });
    const result: ReturnType<typeof realizeConstruction> = realizeConstruction(construction, {
      chord: 0.001, sources: new Map([["chart", part]]),
      grid: new Map([["column", { stationChord: 0.001, phases }]]),
      lofts: new Map([[part, { ...loft, surface }]]),
    });
    assert.equal(gets, expected);
    assert.equal(result.diagnostics.length, expected);
    for (const [index, diagnostic] of result.diagnostics.entries()) {
      const station: number = loft.chain.layers[Math.floor(index / phases)]!.y;
      const phase: number = 2 * Math.PI * (index % phases) / phases;
      assert.equal(diagnostic.detail, warning.reason);
      // Zero tolerance including signed zero. This chart is copied, not resampled.
      const chart: unknown = diagnostic.findings?.[0]?.value;
      assert.ok(Array.isArray(chart) && chart.length === 2);
      assert.ok(Object.is(chart[0], station));
      assert.ok(Object.is(chart[1], phase));
    }
  }
});

test("unknown demands are collected before source access or body assembly", (): void => {
  const unknown: IConstructionJetSample = Object.defineProperty({
    ...samples[1],
    get source(): never { throw new Error("undeclared source read"); },
  }, "type", { value: "constructor" });
  const body: ("boundary" | "mesh")[] = ["mesh", "boundary"];
  Object.defineProperty(body, 1, { value: "__proto__" });
  assert.throws(
    () => queryConstruction(construction, {
      get chord(): never { throw new Error("unrequested grid"); },
    }, { samples: [unknown, samples[0], unknown], body }),
    /sample at samples\[0\]\nUnknown construction sample at samples\[2\]\nUnknown construction demand at body\[1\]/,
  );
});

test("ordered section, jet and point share one exact source lookup without reading any grid", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  let lookups: number = 0;
  class Sources extends Map<string, IAutoMovieViewPart> {
    public override get(key: string): IAutoMovieViewPart | undefined {
      ++lookups;
      return super.get(key);
    }
  }
  const profile: IRealizationProfile = createConstructionRealizationProfile();
  const batch: IConstructionOutput = queryConstruction(construction, {
    profile,
    sources: new Sources([["chart", part]]),
    get chord(): never { throw new Error("unrequested grid"); },
  }, { samples, body: [] });
  assert.equal(lookups, 1);
  assert.equal(profile.counters.loftsCreated, 1);
  assert.equal(batch.realization, null);
  assert.equal(batch.boundary, null);
  const [section, jet, point] = batch.samples;
  assert.ok(section?.type === "section" && section.result.success);
  assert.ok(jet?.type === "jet" && jet.result.success);
  assert.ok(point?.type === "point" && point.result.success);
  const direct: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(direct.chain && direct.surface);
  // Batching must preserve every sample bit and ordered diagnostic.
  exactSample(section.result, ring(direct.chain, 40, samples[0].phases), exactRows);
  exactSample(jet.result, direct.surface.jet(40, 0), exactJet);
  exactRow(point.result.value, jet.result.value.p);
  assert.equal(section.result.value.length, samples[0].phases.length);
  for (const [i, [x, y, z]] of section.result.value.entries()) {
    const phase: number = samples[0].phases[i]!;
    assert.ok(Math.abs(x - 20 * Math.cos(phase)) < 1e-9);
    assert.ok(Math.abs(y - 20 * Math.sin(phase)) < 1e-9);
    assert.ok(Math.abs(Math.hypot(x, y) - 20) < 1e-9);
    assert.ok(Math.abs(z + 40) < 1e-9);
  }
  // Differentiate (20 cos v, 20 sin v, -u) at (40 mm, 0 rad).
  const { p, u, v, uu, uv, vv } = jet.result.value;
  const actual: number[] = [...p, ...u, ...v, ...uu, ...uv, ...vv];
  const expected: number[] = [20, 0, -40, 0, 0, -1, 0, 20, 0, 0, 0, 0, 0, 0, 0, -20, 0, 0];
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries())
    assert.ok(Math.abs(actual[i]! - value) < 1e-9, `jet component ${i}`);
});

test("a foreign occurrence cannot bind by name and a bad station leaves the next request usable", (): void => {
  const result: IConstructionOutput = queryConstruction(construction, {
    chord: 0.001, sources: new Map([["chart", cylinder()]]),
  }, {
    samples: [
      { ...samples[1], source: { ...source } },
      { ...samples[1], station: Infinity },
      { ...samples[1], station: -10 },
      samples[1],
    ],
    body: [],
  });
  assert.deepEqual(result.samples.map((item) => item.result.success), [false, false, false, true]);
});

test("the detached pre-draw boundary agrees with an unmeshed publication", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const profile: IRealizationProfile = createConstructionRealizationProfile();
  const props: IRealizeConstructionProps = { chord: 0.001, sources: new Map([["chart", part]]) };
  const batch: IConstructionOutput = queryConstruction(construction, { ...props, profile }, {
    samples, body: ["boundary"], vertices: [],
  });
  assert.ok(batch.realization);
  assert.deepEqual(batch.vertices, []);
  assert.equal(batch.realization.mesh, null);
  assert.deepEqual(batch.realization.diagnostics, []);
  assert.ok(batch.samples.every((item) => item.result.success));
  assert.equal(profile.counters.loftsCreated, 1);
  assert.equal(profile.counters.meshFacesDrawn, 0);
  assert.equal(profile.counters.meshPlanTriangulateCalls, 0);
  const display: IRealizeConstructionProps = { ...props, grid: new Map([["column", { phases: 24 }]]) };
  const mesh: IConstructionOutput = queryConstruction(construction, display, {
    samples, body: ["boundary", "mesh", "mesh"],
  });
  assert.ok(mesh.realization?.mesh && mesh.realization.mesh.indices.length > 0);
  const { positions, indices, coordinates, owners } = mesh.realization.mesh;
  assert.deepEqual(owners, ["column"]);
  assert.equal(coordinates.length, positions.length);
  // The chart stays in millimetres and radians even though the mesh is in metres.
  for (let i: number = 0; i < positions.length; i += 3) {
    assert.equal(coordinates[i], 0);
    const phase: number = coordinates[i + 2]!;
    assert.ok(Math.abs(positions[i]! - 0.02 * Math.cos(phase)) < 1e-12);
    assert.ok(Math.abs(positions[i + 1]! - 0.02 * Math.sin(phase)) < 1e-12);
    assert.ok(Math.abs(positions[i + 2]! + coordinates[i + 1]! / 1000) < 1e-12);
  }
  let area: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const x: number = positions[a]!;
    const y: number = positions[a + 1]!;
    const z: number = positions[a + 2]!;
    const dzB: number = positions[b + 2]! - z;
    const dzC: number = positions[c + 2]! - z;
    const nx: number = (positions[b + 1]! - y) * dzC - dzB * (positions[c + 1]! - y);
    const ny: number = dzB * (positions[c]! - x) - (positions[b]! - x) * dzC;
    assert.ok(nx * x + ny * y > 0);
    area += Math.hypot(nx, ny) / 2;
  }
  // Lateral projection of an open regular 24-gonal prism, in square metres.
  assert.ok(Math.abs(area - 24 * 2 * 0.02 * Math.sin(Math.PI / 24) * 0.1) < 1e-14);
  // A second view or duplicate demand cannot change the serialized publication.
  exactMesh(mesh.realization.mesh, realizeConstruction(construction, display).mesh);
  assert.ok(mesh.boundary);
  exactBoundary(mesh.boundary.body, batch.realization.body);
  assert.notEqual(mesh.boundary.body, mesh.realization.body);
  assert.notEqual(mesh.boundary.body.faces, mesh.realization.body.faces);
  assert.notEqual(mesh.boundary.surfaces, mesh.realization.surfaces);
  assert.equal(mesh.boundary.surfaces[0], mesh.realization.surfaces[0]);
  const drawn: IConstructionOutput = queryConstruction(construction, display, {
    samples: [], body: ["mesh"],
  });
  assert.equal(drawn.boundary, null);
  exactMesh(drawn.realization?.mesh, mesh.realization.mesh);
  assert.equal(mesh.samples.length, samples.length);
  assert.equal(batch.samples.length, samples.length);
  for (const [i, request] of samples.entries()) {
    const a: IConstructionOutput["samples"][number] = mesh.samples[i]!;
    const b: IConstructionOutput["samples"][number] = batch.samples[i]!;
    assert.deepEqual(new Set(Object.keys(a)), new Set(Object.keys(b)));
    assert.deepEqual(a.diagnostics, b.diagnostics);
    for (const answer of [a, b]) {
      assert.deepEqual(new Set(Object.keys(answer.request)), new Set(Object.keys(request)));
      assert.equal(answer.type, request.type);
      assert.equal(answer.request.type, request.type);
      assert.equal(answer.request.source, request.source);
      assert.ok(Object.is(answer.request.station, request.station));
      if (request.type === "section") {
        assert.ok(answer.request.type === "section");
        exactRow(answer.request.phases, request.phases);
      } else {
        assert.ok(answer.request.type !== "section");
        assert.ok(Object.is(answer.request.phase, request.phase));
      }
    }
    if (a.type === "section" && b.type === "section") exactSample(a.result, b.result, exactRows);
    else if (a.type === "jet" && b.type === "jet") exactSample(a.result, b.result, exactJet);
    else {
      assert.ok(a.type === "point" && b.type === "point");
      exactSample(a.result, b.result, exactRow);
    }
  }
});

test("selection retains inherited controls and leaves unrelated fields unread", (): void => {
  class Settings {
    public get chord(): number { return 0.001; }
    public get sources(): Map<string, IAutoMovieViewPart> {
      ++reads;
      return new Map([["chart", cylinder()]]);
    }
  }
  let reads: number = 0;
  const props: IRealizeConstructionProps = new Settings();
  Object.defineProperty(props, "unused", {
    enumerable: true,
    get(): never { throw new Error("unrelated input reached"); },
  });
  const invalid: IConstructionOutput = queryConstruction(construction, props, {
    samples: [{ ...samples[0], phases: [NaN] }], body: [],
  });
  assert.equal(invalid.samples[0]!.result.success, false);
  assert.equal(reads, 0);
  const combined: IConstructionOutput = queryConstruction(construction, props, {
    samples, body: ["boundary"],
  });
  assert.equal(reads, 1);
  assert.deepEqual(combined.realization?.diagnostics, []);
  assert.ok(combined.samples.every((item) => item.result.success));
});

test("failed attachment preserves boundary diagnostics and the generating host", (): void => {
  const missing: IAutoMovieConstructionSource = { type: "source", name: "end", source: "missing" };
  const root: ReturnType<typeof ConstructionShapes.join> = ConstructionShapes.join("merge", "connection", source, missing, {
    partFace: missing.name, hostFace: source.name,
    part: { station: 0.01, phase: 0 }, host: { station: 0.06, phase: 0 },
  }, { part: { type: "chord", value: 0.001 }, host: { type: "chord", value: 0.001 } });
  const tree: IAutoMovieConstruction = { name: "attachment", root };
  const props: IRealizeConstructionProps = { chord: 0.001, sources: new Map([["chart", cylinder()]]) };
  const direct: IAutoMovieConstructionRealization.IWithoutSkin = realizeConstruction(tree, { ...props, skin: false });
  assert.ok(direct.diagnostics.length > 0);
  const batch: IConstructionOutput = queryConstruction(tree, props, {
    body: ["boundary"],
    samples: [samples[0], { ...samples[1], source: missing }],
  });
  assert.ok(batch.realization);
  assert.equal(batch.realization.mesh, null);
  assert.deepEqual(batch.realization.diagnostics, direct.diagnostics);
  assert.deepEqual(batch.realization.body.faces.map((face) => face.chain),
    direct.body.faces.map((face) => face.chain));
  assert.deepEqual(batch.samples.map((entry) => entry.result.success), [true, false]);
});

test("a post trims its host while the requested original chart remains intact", (): void => {
  const assembly: ReturnType<typeof ConstructionShapes.assembly> = ConstructionShapes.assembly(1, "left");
  assert.ok(assembly.type === "join" && assembly.host.type === "join");
  const join: IAutoMovieConstructionNode = assembly.host.host;
  assert.ok(join.type === "join" && join.host.type === "view");
  const beam: ReturnType<typeof partConstructionViews> = partConstructionViews(join.host);
  assert.ok(beam.success);
  const owner: IAutoMovieConstructionSource = {
    type: "source", name: join.host.name, source: "beam",
  };
  const tree: IAutoMovieConstruction = { name: "bracket", root: { ...join, host: owner } };
  const props: IRealizeConstructionProps = { chord: 0.001, sources: new Map([[owner.source, beam.value]]) };
  const profile: IRealizationProfile = createConstructionRealizationProfile();
  const batch: IConstructionOutput = queryConstruction(tree, { ...props, profile }, {
    body: ["boundary"],
    samples: [{ ...samples[0], source: owner, station: 100 }],
  });
  const direct: IAutoMovieConstructionRealization.IWithoutSkin = realizeConstruction(tree, { ...props, skin: false });
  assert.ok(batch.realization);
  assert.deepEqual(batch.realization.diagnostics, []);
  exactBoundary(batch.realization.body, direct.body);
  const [host, post, blend] = batch.realization.body.faces;
  assert.ok(host && post && blend);
  assert.equal(host.chain, owner.name);
  assert.equal(post.chain, join.part.name);
  assert.equal(blend.chain, join.name);
  const shared: Set<number> = new Set(blend.cycles.flatMap((cycle) => cycle.points));
  for (const face of [host, post])
    assert.ok(face.cycles.some((cycle) =>
      cycle.points.length > 0 && cycle.points.every((index) => shared.has(index)),
    ));
  const [section] = batch.samples;
  assert.ok(section?.type === "section" && section.result.success);
  const original: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(beam.value);
  assert.ok(original.chain);
  exactSample(section.result, ring(original.chain, 100, samples[0].phases), exactRows);
  // At the centre of the uncut beam, u points along +Z and v along +Y.
  for (const [i, [x, y, z]] of section.result.value.entries()) {
    const phase: number = samples[0].phases[i]!;
    assert.ok(Math.abs(x) < 1e-9);
    assert.ok(Math.abs(y - 30 * Math.sin(phase)) < 1e-9);
    assert.ok(Math.abs(z - 30 * Math.cos(phase)) < 1e-9);
  }
  assert.equal(profile.counters.loftsCreated, 2);
  assert.equal(profile.counters.merges, 1);
  assert.equal(profile.counters.meshFacesDrawn, 0);
  assert.ok(batch.boundary && batch.realization.mesh === null);
  const indices: number[] = [...shared];
  const positions: ReturnType<ReturnType<typeof prepareConstructionBoundary>> =
    prepareConstructionBoundary()(batch.boundary, indices, new Set(batch.boundary.surfaces));
  assert.ok(positions.success);
  assert.equal(positions.value.length, 96);
  for (const [i, index] of indices.entries()) {
    const [x, y, z] = positions.value[i]!;
    const beamPoint: boolean = batch.realization.body.points[index]!.chain === owner.name;
    assert.ok(Math.abs((beamPoint ? Math.hypot(y, z) : Math.hypot(x, y)) - (beamPoint ? 30 : 15)) < 1e-9);
  }
  batch.boundary.body.points[0]!.chart[0] += 20;
  batch.boundary.body.faces[2]!.cycles[0]!.points.pop();
  exactBoundary(batch.realization.body, direct.body);
});

test("a boundary and vertex request keeps shared point numbers through drawing", (): void => {
  const assembly: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(assembly.type === "join" && assembly.host.type === "join");
  const tree: IAutoMovieConstruction = { name: "bracket", root: assembly.host.host };
  const direct: ReturnType<typeof realizeConstruction> = realizeConstruction(tree, { chord: 0.001 });
  assert.ok(direct.mesh && direct.body.points.length > 0);
  const batch: IConstructionOutput = queryConstruction(tree, { chord: 0.001 }, {
    samples: [], body: ["boundary"],
    vertices: Array.from({ length: direct.mesh.positions.length / 3 }, (_, raw: number): number => raw),
  });
  assert.ok(batch.boundary && batch.vertices && batch.realization?.mesh);
  exactBoundary(batch.boundary.body, direct.body);
  exactMesh(batch.realization.mesh, direct.mesh);
  const points: Set<number> = new Set();
  let interior: number = 0;
  for (const [raw, row] of batch.vertices.entries()) {
    assert.ok(row.success);
    const index: number | null = row.value.boundary;
    if (index === null) {
      ++interior;
      continue;
    }
    const point: IAutoMovieSolidBody.IPublishedPoint | undefined = batch.boundary.body.points[index];
    assert.ok(point);
    assert.equal(point.chain, direct.mesh.owners[direct.mesh.coordinates[3 * raw]!]);
    exactRow(point.chart, direct.mesh.coordinates.slice(3 * raw + 1, 3 * raw + 3));
    assert.ok(!points.has(index));
    points.add(index);
  }
  assert.equal(points.size, direct.body.points.length);
  assert.ok(interior > 0);
});

test("final vertices follow the committed chart and incidence across equal-size trims and rollback", (): void => {
  const assembly: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(assembly.type === "join" && assembly.host.type === "join");
  const join: IAutoMovieConstructionNode = assembly.host.host;
  assert.ok(join.type === "join" && join.host.type === "view");
  const beam: ReturnType<typeof partConstructionViews> = partConstructionViews(join.host);
  assert.ok(beam.success);
  const host: IAutoMovieConstructionSource = { type: "source", name: join.host.name, source: "beam" };
  const tree: IAutoMovieConstruction = { name: "bracket", root: { ...join, host } };
  const edited: IAutoMovieConstruction = {
    ...tree, root: { ...join, host, partWidth: { type: "chord", value: 0.004 } },
  };
  const settings: IRealizeConstructionProps = { chord: 0.001, sources: new Map([[host.source, beam.value]]) };
  const first: ReturnType<typeof realizeConstruction> = realizeConstruction(tree, settings);
  const second: ReturnType<typeof realizeConstruction> = realizeConstruction(edited, settings);
  assert.ok(first.mesh && second.mesh);
  assert.equal(first.mesh.positions.length, second.mesh.positions.length);
  assert.equal(first.mesh.indices.length, second.mesh.indices.length);
  const corner: number = first.mesh.indices.findIndex((raw: number, i: number): boolean =>
    raw !== second.mesh!.indices[i]);
  assert.ok(corner >= 0);
  const raw: number = first.mesh.indices[corner]!;
  const query: IConstructionQuery = { samples: [], body: [], vertices: [raw, 0, raw, -1, Infinity] };
  const seen: IConstructionVertex[] = [];
  for (const [input, direct] of [[tree, first], [edited, second]] as const) {
    const observations: Parameters<NonNullable<IRealizeConstructionProps["onMesh"]>>[] = [];
    const batch: IConstructionOutput = queryConstruction(input, {
      ...settings,
      onMesh(mesh, triangle): void { observations.push([mesh, triangle]); },
    }, query);
    assert.ok(batch.realization?.mesh && batch.vertices);
    assert.equal(observations.length, 1);
    const [emitted, read] = observations[0]!;
    assert.equal(emitted, batch.realization.mesh);
    const ordinal: number = Math.floor(corner / 3);
    const directed: ReturnType<typeof read> = read(ordinal);
    assert.ok(directed.success);
    assert.deepEqual(directed.value.map((vertex) => vertex.raw),
      direct.mesh!.indices.slice(3 * ordinal, 3 * ordinal + 3));
    for (const invalid of [-1, 0.25, emitted.indices.length / 3, NaN])
      assert.equal(read(invalid).success, false);
    exactMesh(batch.realization.mesh, direct.mesh);
    assert.deepEqual(batch.realization.diagnostics, direct.diagnostics);
    const [row, origin, again, missing, invalid] = batch.vertices;
    assert.ok(row?.success && origin?.success && again?.success);
    assert.ok(missing && !missing.success && invalid && !invalid.success);
    assert.equal(origin.value.declaration, host);
    assert.equal(origin.value.generation, row.value.generation);
    assert.equal(directed.value[0].generation, row.value.generation);
    directed.value[0].chart[0] = NaN;
    directed.value[0].position[1] = NaN;
    const next: ReturnType<typeof read> = read(ordinal);
    assert.ok(next.success && Number.isFinite(next.value[0].chart[0]) && Number.isFinite(next.value[0].position[1]));
    assert.equal(row.value.authority, batch.realization.surfaces[row.value.face]);
    assert.equal(row.value.declaration, join.part);
    assert.equal(row.value.orientation, row.value.authority.orientation);
    const point: number | null = row.value.boundary;
    assert.ok(point !== null);
    const body: IAutoMovieConstructionRealization.IRealization["body"] = batch.realization.body;
    // Both witnesses copy this exact row. Zero tolerance includes the sign
    // of zero in the native chart and the emitted metre position.
    for (const [axis, value] of row.value.chart.entries())
      assert.ok(Object.is(value, body.points[point]!.chart[axis]));
    assert.ok(body.faces.some((face) => face.chain === join.name &&
      face.cycles.some((cycle) => cycle.points.includes(point))));
    const [x, y] = row.value.position;
    assert.ok(Math.abs(Math.hypot(x, y) - 0.015) < 1e-12);
    for (const [axis, value] of row.value.position.entries())
      assert.ok(Object.is(value, batch.realization.mesh.positions[raw * 3 + axis]));
    assert.deepEqual(row.value.corners, batch.realization.mesh.indices.flatMap(
      (index: number, i: number): number[] => index === raw ? [i] : [],
    ));
    again.value.corners.length = 0;
    again.value.position[0] = 7;
    batch.realization.mesh.coordinates[raw * 3 + 1] = -9;
    assert.ok(row.value.corners.length && row.value.position[0] !== 7 && row.value.chart[0] !== -9);
    seen.push(row.value);
  }
  assert.notEqual(seen[0]!.generation, seen[1]!.generation);
  assert.ok(seen[0]!.corners.includes(corner) && !seen[1]!.corners.includes(corner));
  assert.ok(Math.abs(seen[0]!.chart[0] - seen[1]!.chart[0] - 1) < 1e-9);
  const rejected: IConstructionOutput = queryConstruction({
    ...tree, root: { ...join, host, part: { type: "source", name: join.part.name, source: "missing" } },
  }, settings, query);
  const survivor: NonNullable<IConstructionOutput["vertices"]>[number] = rejected.vertices![0]!;
  assert.ok(rejected.realization?.diagnostics.length && survivor.success);
  assert.equal(survivor.value.declaration, host);
  assert.equal(survivor.value.boundary, null);
  assert.notEqual(survivor.value.generation, seen[1]!.generation);
  const collapsed: IConstructionOutput = queryConstruction({
    name: "collapsed", root: ConstructionShapes.cylinder("beam", ConstructionShapes.DOWN, 0.02, 0),
  }, settings, query);
  assert.ok(collapsed.realization?.mesh);
  assert.equal(collapsed.realization.mesh.positions.length, 0);
  assert.ok(collapsed.realization.diagnostics.some((row) => row.detail.includes("strictly increasing")));
  assert.ok(collapsed.vertices?.every((row) => !row.success));
});

test("sample requests read each declared field once before the source can change", (): void => {
  const seen: string[] = [];
  const request: IConstructionPointSample = {
    get type(): "point" { seen.push("type"); return "point"; },
    get source(): IAutoMovieConstructionSource {
      if (seen.includes("source")) throw new Error("second source read");
      seen.push("source");
      return source;
    },
    get station(): number { seen.push("station"); return 40; },
    get phase(): number { seen.push("phase"); return 0; },
  };
  const phases: number[] = [0, 1, 2];
  const result: IConstructionOutput = queryConstruction(construction, {
    chord: 0.001,
    get sources(): Map<string, IAutoMovieViewPart> {
      phases.length = 0;
      return new Map([["chart", cylinder()]]);
    },
  }, {
    samples: [request, {
      ...samples[0],
      get phases(): number[] { seen.push("phases"); return phases; },
    }],
    body: [],
  });
  assert.deepEqual(seen, ["type", "source", "station", "phase", "phases"]);
  const [point, section] = result.samples;
  assert.ok(point?.type === "point" && point.result.success);
  assert.ok(section?.type === "section" && section.result.success);
  assert.equal(section.result.value.length, 3);
});

test("each answer owns supplied diagnostics, callback tuples and failures", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(loft.surface);
  const finding: IAutoMovieGeometryError = {
    ...refuseGeometry("surface", "probe").errors[0]!,
    severity: "warning",
    location: { point: { x: 0, y: -0, z: 0 } },
    value: { rows: [3], read: loft.surface.jet },
  };
  const diagnostic: IAutoMovieLoftContract.IDiagnostic = {
    producer: source.name, level: 2, contract: "probe", detail: "retained", findings: [finding],
  };
  const sample: ReturnType<typeof loft.surface.jet> = loft.surface.jet(40, 0);
  assert.ok(sample.success);
  const expected: typeof sample.value = structuredClone(sample.value);
  // A 20 mm cylinder running down -Z has a unit axial derivative.
  assert.ok(Math.abs(expected.u[2] + 1) < 1e-9);
  assert.ok(Math.abs(Math.hypot(...expected.v) - 20) < 1e-9);
  const supplied: IAutoMovieViewLoft.IResult = {
    ...loft, diagnostics: [diagnostic],
    surface: { ...loft.surface, jet: () => sample },
  };
  const output: IConstructionOutput = queryConstruction(construction, {
    chord: 0.001, sources: new Map([["chart", part]]), lofts: new Map([[part, supplied]]),
  }, { samples: [samples[1], samples[1]], body: ["boundary"] });
  const [first, second] = output.samples;
  assert.ok(first?.type === "jet" && first.result.success && second?.type === "jet" && second.result.success);
  function retained(records: readonly IAutoMovieLoftContract.IDiagnostic[]): void {
    assert.equal(records.length, 1);
    const { findings, ...record } = records[0]!;
    assert.deepEqual(record, {
      producer: source.name, level: 2, contract: "probe", detail: "retained",
    });
    assert.equal(findings?.length, 1);
    const { location, ...evidence } = findings![0]!;
    const { location: baseline, ...original } = finding;
    assert.deepEqual(evidence, original);
    assert.ok(location?.point && baseline?.point);
    assert.deepEqual(Object.keys(location), ["point"]);
    assert.deepEqual(new Set(Object.keys(location.point)), new Set(["x", "y", "z"]));
    for (const point of [baseline.point, location.point])
      exactRow([point.x, point.y, point.z], [0, -0, 0]);
  }
  first.result.value.u[1] += 1;
  first.diagnostics[0]!.detail = "modified";
  const changed: IAutoMovieGeometryError = first.diagnostics[0]!.findings![0]!;
  changed.location!.point!.x += 2;
  Object.assign(changed.value!, { rows: [4] });
  exactJet(sample.value, expected);
  exactJet(second.result.value, expected);
  assert.equal(diagnostic.detail, "retained");
  assert.deepEqual(finding.value, { rows: [3], read: loft.surface.jet });
  assert.equal(finding.location!.point!.x, 0);
  retained(second.diagnostics);
  const reported: IAutoMovieGeometryError = output.realization!.diagnostics[0]!.findings![0]!;
  reported.location!.point!.x += 5;
  assert.equal(finding.location!.point!.x, 0);
  retained(second.diagnostics);
  const failure: IConstructionOutput = queryConstruction(construction, { chord: 0.001 }, {
    samples: [samples[0], samples[2]], body: ["boundary"],
  });
  const [a, b] = failure.samples;
  assert.ok(a && !a.result.success && b && !b.result.success);
  Object.assign(a.result.errors[0]!, { reason: "changed" });
  assert.match(b.result.errors[0]!.reason, /absent/);
  assert.match(failure.realization!.diagnostics[0]!.findings![0]!.reason, /absent/);
});

test("native sections and coefficient-only splines use the same inclusive source interval", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(loft.chain?.nativeSource && loft.chain.basis === "spline");
  const { nativeSource, ...coefficients } = loft.chain;
  assert.ok(nativeSource);
  for (const chain of [loft.chain, coefficients]) {
    const profile: IRealizationProfile = createConstructionRealizationProfile();
    const selected: IConstructionQuery["samples"] = [-1e-10, 0, 100, 100 + 1e-10].flatMap(
      (station: number) => samples.map((sample) => ({ ...sample, station })),
    );
    const batch: IConstructionOutput = queryConstruction(construction, {
      chord: 0.001, sources: new Map([["chart", part]]), profile,
      lofts: new Map([[part, { ...loft, chain }]]),
    }, { samples: selected, body: [] });
    assert.equal(profile.counters.loftsReused, 1);
    assert.equal(profile.counters.loftsCreated, 0);
    assert.deepEqual(batch.samples.map((answer) => answer.result.success), [
      false, false, false, true, true, true, true, true, true, false, false, false,
    ]);
    const bare: IConstructionOutput = queryConstruction(construction, {
      chord: 0.001, sources: new Map([["chart", part]]),
      lofts: new Map([[part, { ...loft, chain, surface: null }]]),
    }, { samples: selected.filter((sample) => sample.type === "section"), body: [] });
    assert.deepEqual(bare.samples.map((answer) => answer.result.success), [false, true, true, false]);
  }
});

test("a section admits the retained cap through its pole and nothing beyond it", (): void => {
  const definition: ReturnType<typeof partConstructionViews> = partConstructionViews(
    ConstructionShapes.ellipsoid("column", ConstructionShapes.DOWN, 0.02, 0.015, 0.05),
  );
  assert.ok(definition.success);
  const part: IAutoMovieViewPart = definition.value;
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  assert.ok(loft.surface && loft.chain?.pole?.source && loft.chain.opposite?.source);
  assert.ok(loft.chain.layers[0]!.y > -49 && loft.chain.layers.at(-1)!.y < 49);
  for (const surface of [loft.surface, null]) {
    const selected: IConstructionSectionSample[] = [-50 - 1e-10, -50, -49, 49, 50, 50 + 1e-10].map(
      (station: number): IConstructionSectionSample => ({ ...samples[0], station }),
    );
    const batch: IConstructionOutput = queryConstruction(construction, {
      chord: 0.001, sources: new Map([["chart", part]]),
      lofts: new Map([[part, { ...loft, surface }]]),
    }, { samples: selected, body: [] });
    assert.deepEqual(batch.samples.map((answer) => answer.result.success),
      [false, true, true, true, true, false]);
    for (const i of [1, 4]) {
      const answer: IConstructionOutput["samples"][number] = batch.samples[i]!;
      assert.ok(answer.type === "section" && answer.result.success);
      for (const [x, y, z] of answer.result.value)
        assert.ok(Math.hypot(x, y, z + selected[i]!.station) < 1e-9);
    }
  }
});

test("a same-named source with another radius never reuses the retained loft, samples or vertex rows", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const wider: ReturnType<typeof partConstructionViews> = partConstructionViews(
    ConstructionShapes.cylinder("column", ConstructionShapes.DOWN, 0.025, 0.1),
  );
  assert.ok(wider.success);
  // The caller retains only the first occurrence's loft under its identity.
  const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> =
    new Map([[part, AutoMovieCoreViewLoft.create(part)]]);
  const query: IConstructionQuery = { samples: [samples[2]], body: ["mesh"], vertices: [0] };
  const rows: IConstructionVertex[] = [];
  const meshes: IAutoMovieConstructionRealization.IMesh[] = [];
  for (const [input, radius, reused] of [[part, 20, 1], [wider.value, 25, 0]] as const) {
    const profile: IRealizationProfile = createConstructionRealizationProfile();
    const settings: IRealizeConstructionProps = { chord: 0.001, sources: new Map([["chart", input]]) };
    const batch: IConstructionOutput = queryConstruction(construction, { ...settings, lofts, profile }, query);
    assert.equal(profile.counters.loftsReused, reused);
    assert.equal(profile.counters.loftsCreated, 1 - reused);
    assert.ok(batch.realization?.mesh);
    // Incremental reuse must equal a full direct reconstruction bit for bit.
    const direct: ReturnType<typeof realizeConstruction> = realizeConstruction(construction, settings);
    exactMesh(batch.realization.mesh, direct.mesh);
    assert.deepEqual(batch.realization.diagnostics, direct.diagnostics);
    const [point] = batch.samples;
    assert.ok(point?.type === "point" && point.result.success);
    assert.ok(Math.abs(point.result.value[0] - radius) < 1e-9);
    const row: NonNullable<IConstructionOutput["vertices"]>[number] | undefined = batch.vertices?.[0];
    assert.ok(row?.success);
    assert.equal(row.value.authority, batch.realization.surfaces[0]);
    assert.ok(Math.abs(Math.hypot(row.value.position[0], row.value.position[1]) - radius / 1000) < 1e-12);
    rows.push(row.value);
    meshes.push(batch.realization.mesh);
  }
  // Equal names, chart rows and connectivity still name two generations.
  assert.deepEqual(meshes[1]!.indices, meshes[0]!.indices);
  exactRow(meshes[1]!.coordinates, meshes[0]!.coordinates);
  assert.notEqual(rows[1]!.generation, rows[0]!.generation);
  assert.notEqual(rows[1]!.authority, rows[0]!.authority);
  exactRow(rows[1]!.chart, rows[0]!.chart);
});

test("a reflected chart keeps its image but reports the reversed orientation and outward winding", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  const original: IAutoMovieSolidSurface | null = loft.surface;
  assert.ok(original);
  function negate([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [-x, -y, -z];
  }
  // Coordinate reversal reverses the outward sign of S_u x S_v.
  const reflected: IAutoMovieSolidSurface = {
    ...original,
    orientation: original.orientation === 1 ? -1 : 1,
    point: (u: number, v: number): ReturnType<typeof solidSurfacePoint> => solidSurfacePoint(original, u, -v),
    jet(u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
      const jet: ReturnType<IAutoMovieSolidSurface["jet"]> = original.jet(u, -v);
      if (!jet.success) return jet;
      const { v: dv, uv } = jet.value;
      return { ...jet, value: { ...jet.value, v: negate(dv), uv: negate(uv) } };
    },
  };
  const phase: number = 0.3;
  const query: IConstructionQuery = {
    samples: [{ ...samples[1], phase }], body: ["mesh"], vertices: [0],
  };
  const answers: IConstructionVertex[] = [];
  for (const surface of [original, reflected]) {
    const batch: IConstructionOutput = queryConstruction(construction, {
      chord: 0.001, sources: new Map([["chart", part]]),
      lofts: new Map([[part, { ...loft, surface }]]),
    }, query);
    assert.ok(batch.realization?.mesh);
    assert.deepEqual(batch.realization.diagnostics, []);
    const [jet] = batch.samples;
    assert.ok(jet?.type === "jet" && jet.result.success);
    const expected: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(40, phase);
    assert.ok(expected.success);
    exactJet(jet.result.value, expected.value);
    // The reflected chart reaches the mirrored phase of the same cylinder.
    const angle: number = surface === original ? phase : -phase;
    assert.ok(Math.abs(jet.result.value.p[0] - 20 * Math.cos(angle)) < 1e-9);
    assert.ok(Math.abs(jet.result.value.p[1] - 20 * Math.sin(angle)) < 1e-9);
    const row: NonNullable<IConstructionOutput["vertices"]>[number] | undefined = batch.vertices?.[0];
    assert.ok(row?.success);
    assert.equal(row.value.authority, surface);
    assert.equal(row.value.orientation, surface.orientation);
    answers.push(row.value);
    // Every triangle must face out of the unchanged image whatever the chart sign.
    const { positions, indices } = batch.realization.mesh;
    assert.ok(indices.length > 0);
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = 3 * indices[i]!;
      const b: number = 3 * indices[i + 1]!;
      const c: number = 3 * indices[i + 2]!;
      const x: number = positions[a]!;
      const y: number = positions[a + 1]!;
      const dzB: number = positions[b + 2]! - positions[a + 2]!;
      const dzC: number = positions[c + 2]! - positions[a + 2]!;
      const nx: number = (positions[b + 1]! - y) * dzC - dzB * (positions[c + 1]! - y);
      const ny: number = dzB * (positions[c]! - x) - (positions[b]! - x) * dzC;
      assert.ok(nx * x + ny * y > 0, `inward triangle ${i / 3}`);
    }
  }
  assert.notEqual(answers[1]!.orientation, answers[0]!.orientation);
  assert.notEqual(answers[1]!.generation, answers[0]!.generation);
});

test("a cut's inverted wall reports the reversed orientation and faces into the removed sphere", (): void => {
  // The cavity fixture of the public construction suite at a coarser chord.
  const cavity: { x: number; r: number } = { x: 0.04, r: 0.015 };
  const plane: number = (0.04 ** 2 - cavity.r ** 2 + cavity.x ** 2) / (2 * cavity.x);
  const mouth: number = Math.sqrt(0.04 ** 2 - plane ** 2);
  const tree: IAutoMovieConstruction = {
    name: "made",
    root: ConstructionShapes.join(
      "diff", "cavity.cut",
      ConstructionShapes.ellipsoid("ball", ConstructionShapes.DOWN, 0.04, 0.04, 0.04),
      ConstructionShapes.ellipsoid("cavity", {
        origin: { x: cavity.x, y: 0, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 },
      }, cavity.r, cavity.r, cavity.r),
      {
        partFace: "cavity", hostFace: "ball",
        part: { station: -mouth + 0.0005, phase: Math.PI },
        host: { station: -mouth + 0.0005, phase: 0.01 },
      },
      { part: { type: "chord", value: 0.001 }, host: { type: "chord", value: 0.001 } },
      {
        type: "angle", centre: { x: plane, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 }, reference: { x: 0, y: 0, z: 1 },
      },
    ),
  };
  const settings: IRealizeConstructionProps = { chord: 0.001 };
  const direct: ReturnType<typeof realizeConstruction> = realizeConstruction(tree, settings);
  assert.ok(direct.mesh);
  const rows: number = direct.mesh.positions.length / 3;
  const batch: IConstructionOutput = queryConstruction(tree, settings, {
    samples: [], body: ["boundary", "mesh"],
    vertices: Array.from({ length: rows }, (_, raw: number): number => raw),
  });
  assert.ok(batch.realization?.mesh && batch.boundary && batch.vertices);
  assert.deepEqual(batch.realization.diagnostics, []);
  assert.deepEqual(batch.realization.diagnostics, direct.diagnostics);
  exactMesh(batch.realization.mesh, direct.mesh);
  exactBoundary(batch.boundary.body, direct.body);
  const { body } = batch.realization;
  const wall: IAutoMovieSolidBody.IPublishedFace | undefined = body.faces.find((face) => face.chain === "cavity");
  const shell: IAutoMovieSolidBody.IPublishedFace | undefined = body.faces.find((face) => face.chain === "ball");
  assert.ok(wall?.inverted === true && shell && shell.inverted !== true);
  const { positions, indices, owners, coordinates } = batch.realization.mesh;
  const counts: Map<string, number> = new Map();
  for (const row of batch.vertices) {
    assert.ok(row.success);
    const { authority, orientation, raw } = row.value;
    const name: string = owners[coordinates[3 * raw]!]!;
    assert.equal(authority.name, name);
    if (name !== "cavity" && name !== "ball") continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    assert.equal(orientation, name === "cavity" ? -authority.orientation : authority.orientation);
  }
  assert.ok((counts.get("cavity") ?? 0) > 0 && (counts.get("ball") ?? 0) > 0);
  // Out of the solid is away from the ball's centre on its shell and toward
  // the removed sphere's centre on the wall.
  const faced: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const name: string = owners[coordinates[3 * a]!]!;
    if ((name !== "cavity" && name !== "ball") ||
      owners[coordinates[3 * b]!] !== name || owners[coordinates[3 * c]!] !== name) continue;
    const p: number[] = [0, 1, 2].map((k: number): number => positions[3 * a + k]!);
    const e: number[] = [0, 1, 2].map((k: number): number => positions[3 * b + k]! - p[k]!);
    const f: number[] = [0, 1, 2].map((k: number): number => positions[3 * c + k]! - p[k]!);
    const n: number[] = [
      e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!,
    ];
    const outward: number[] = name === "ball" ? p : [cavity.x - p[0]!, -p[1]!, -p[2]!];
    assert.ok(n[0]! * outward[0]! + n[1]! * outward[1]! + n[2]! * outward[2]! > 0,
      `${name} triangle ${i / 3} faces into the solid`);
    faced.set(name, (faced.get(name) ?? 0) + 1);
  }
  assert.ok((faced.get("cavity") ?? 0) > 0 && (faced.get("ball") ?? 0) > 0);
  // Boundary positions on the wall come from the generating cutter sphere, in mm.
  const selected: number[] = body.points.flatMap((point, index: number): number[] =>
    point.chain === "cavity" ? [index] : []);
  assert.ok(selected.length > 0);
  const read: ReturnType<ReturnType<typeof prepareConstructionBoundary>> =
    prepareConstructionBoundary()(batch.boundary, selected, new Set(batch.boundary.surfaces));
  assert.ok(read.success);
  const emitted: Map<number, AutoMovieVector3Tuple> = new Map();
  for (const row of batch.vertices)
    if (row.success && row.value.boundary !== null) emitted.set(row.value.boundary, row.value.position);
  for (const [i, [x, y, z]] of read.value.entries()) {
    // The lofted sphere keeps the fixture's 0.1 mm bound.
    assert.ok(Math.abs(Math.hypot(x - 1000 * cavity.x, y, z) - 1000 * cavity.r) < 0.1);
    // The reader and the drawn vertex sample one chart row of one authority.
    const position: AutoMovieVector3Tuple | undefined = emitted.get(selected[i]!);
    assert.ok(position);
    assert.ok(Math.hypot(x / 1000 - position[0], y / 1000 - position[1], z / 1000 - position[2]) < 1e-12);
  }
});

test("a station-grid throw after loft selection leaves the generating sample accessible", (): void => {
  const part: IAutoMovieViewPart = cylinder();
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
  const profile: IRealizationProfile = createConstructionRealizationProfile();
  let visits: number = 0;
  const batch: IConstructionOutput = queryConstruction(construction, {
    get chord(): number {
      if (++visits > 1) throw new Error("late grid failure");
      return 0.001;
    },
    profile, sources: new Map([["chart", part]]), lofts: new Map([[part, loft]]),
  }, { samples, body: ["boundary"] });
  assert.equal(profile.counters.loftsReused, 1);
  assert.equal(profile.counters.loftsCreated, 0);
  assert.equal(batch.realization?.body.faces.length, 0);
  assert.match(batch.realization!.diagnostics[0]!.detail, /late grid failure/);
  assert.ok(batch.samples.every((answer) => answer.result.success));
});
