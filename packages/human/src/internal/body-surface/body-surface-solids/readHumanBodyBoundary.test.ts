import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometrySolidChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionChartPoint,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
  IAutoMovieVector3,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyTreeRealize } from "../../body-anatomy/body-tree/humanBodyTreeRealize";
import { humanNativeSourceLawCreate } from "../../conic/native-source-law/humanNativeSourceLawCreate";
import { makeCylinderPart } from "../../test/geometry/makeCylinderPart";
import type { HumanBodyBoundaryRequest } from "./HumanBodyBoundaryRequest";
import type { IHumanBodyBoundary } from "./IHumanBodyBoundary";
import type { IHumanBodyBoundarySampler } from "./IHumanBodyBoundarySampler";
import { prepareHumanBodyBoundary } from "./prepareHumanBodyBoundary";

/** One-shot owner for tests that release a publication after each query. */
function sampleOnce(
  publication: IAutoMovieHumanBodyTree.IOutput,
  requests: readonly HumanBodyBoundaryRequest[],
): ReturnType<ReturnType<typeof prepareHumanBodyBoundary>> {
  return prepareHumanBodyBoundary(publication)(requests);
}

/** Polar ray intersection with the analytic ellipse in figure mm. */
function ellipse(u: number, v: number, scale: number): AutoMovieVector3Tuple {
  const x: number = Math.cos(v);
  const z: number = Math.sin(v);
  const radius: number = 1 / Math.hypot(x / (40 * scale), z / 25);
  return [radius * x, 200 + u, 100 + radius * z];
}

/** Cut a through-opening with four known feet. The declaration uses metres. */
function trim(scale: number): IAutoMovieHumanBodyTree.IOutput {
  const original: IAutoMovieViewPart = makeCylinderPart(
    "wall", [0, 200, 100], [0, 290, 100], [1, 0, 0], 25, [0, 40, 90],
  );
  const part: IAutoMovieViewPart = humanNativeSourceLawCreate(
    original, original.axis, [40 * scale / 25, 1], [],
  );
  const guesses: IAutoMovieConstructionChartPoint[] = [
    { station: 0.035, phase: 1 },
    { station: 0.045, phase: 1.2 },
    { station: 0.055, phase: 1 },
    { station: 0.045, phase: 0.8 },
  ];
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const output: IAutoMovieHumanBodyTree.IOutput = humanBodyTreeRealize(
    "body", {
      type: "trim", name: "opening", face: part.name,
      host: { type: "source", name: part.name, source: "arm" },
      guesses,
      landmarks: guesses.map((guess: IAutoMovieConstructionChartPoint): IAutoMovieVector3 => {
        const [x, y, z]: AutoMovieVector3Tuple = ellipse(1000 * guess.station, guess.phase, scale);
        return { x: x / 1000, y: y / 1000, z: z / 1000 };
      }),
    },
    { gap: 1, count: 48, tolerance: 1e-9, grazing: 0.05 },
    diagnostics, new Map([["arm", part]]),
  );
  assert.deepEqual(diagnostics, []);
  return output;
}

test("closed trim samples its original point owners in traversal order across edits", (): void => {
  const original: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const edited: IAutoMovieHumanBodyTree.IOutput = trim(1.25);
  for (const [publication, scale] of [[original, 1], [edited, 1.25]] as const) {
    const body: IAutoMovieSolidBody.IPublished = publication.body;
    const cycle: IAutoMovieSolidBody.IPublishedFaceCycle = body.faces[0]!.cycles[0]!;
    assert.equal(cycle.kind, "hole");
    assert.ok(cycle.points.length >= 4);
    const index: number = cycle.points.at(-1)!;
    const point: HumanBodyBoundaryRequest = {
      publication, type: "point", index, point: body.points[index]!,
    };
    const traversal: HumanBodyBoundaryRequest = {
      publication, type: "cycle", role: "cycles", face: 0, index: 0, cycle,
    };
    const sampled: ReturnType<typeof sampleOnce> =
      sampleOnce(publication, [point, traversal, point]);
    assert.ok(sampled.success);
    assert.equal(sampled.value.cycles[0]!.cycle, cycle);
    assert.deepEqual(sampled.value.points.map((p: IHumanBodyBoundary["points"][number]): number => p.index), [index, ...cycle.points, index]);
    for (const sample of sampled.value.points) {
      const raw: number = sample.index;
      assert.equal(sample.source, body.points[raw]);
      assert.equal(sample.chain, publication.chains[0]);
      const [u, v]: [number, number] = sample.source.chart;
      const expected: AutoMovieVector3Tuple = ellipse(u, v, scale);
      // Rational section evaluation at <300 mm permits a few dozen ulps.
      for (let i: number = 0; i < 3; ++i)
        assert.ok(nclose(sample.position[i]!, expected[i]!, 1e-12));
    }
    const other: IAutoMovieHumanBodyTree.IOutput = publication === original ? edited : original;
    for (const request of [
      point, traversal, { ...point, publication: other }, { ...traversal, publication: other },
    ]) assert.equal(sampleOnce(other, [request]).success, false);
    assert.equal(sampleOnce(publication, [
      { ...traversal, role: "domainLoops" },
    ]).success, false);
  }
});

test("empty selection touches no geometry and certified repeats reuse a clean sample", (): void => {
  const empty: IAutoMovieHumanBodyTree.IOutput = {
    get chains(): IAutoMovieLoftChain[] { throw new Error("unrequested chain"); },
    get body(): IAutoMovieSolidBody.IPublished { throw new Error("unrequested trim"); },
  };
  assert.ok(sampleOnce(empty, []).success);
  const original: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const chain: IAutoMovieLoftChain = original.chains[0]!;
  const actual: ReturnType<typeof AutoMovieGeometrySolidChain.surface> =
    AutoMovieGeometrySolidChain.surface(chain);
  assert.ok(actual.success);
  let reads: number = 0;
  const scratch: AutoMovieVector3Tuple = [1, 2, 3];
  const surface: IAutoMovieSolidSurface = {
    ...actual.value,
    point(): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
      ++reads;
      return { success: true, value: scratch };
    },
  };
  const publication: IAutoMovieHumanBodyTree.IOutput = {
    body: original.body,
    chains: [
      { ...chain, orientation: surface.orientation, solid: { surface, stations: [0, 90] } },
      { ...chain, name: "other", get solid(): never { throw new Error("unused surface"); } },
    ],
  };
  const point: HumanBodyBoundaryRequest = {
    type: "point", publication, index: 0, point: publication.body.points[0]!,
  };
  const read: ReturnType<typeof prepareHumanBodyBoundary> =
    prepareHumanBodyBoundary(publication, undefined, new Set(publication.chains));
  const single: ReturnType<typeof sampleOnce> = read([point, point]);
  assert.ok(single.success);
  assert.equal(reads, 1);
  assert.equal(single.warnings, undefined);
  scratch[0] = 0;
  assert.equal(single.value.points[0]!.position[0], 1);
  single.value.points[0]!.position[0] = -1;
  assert.equal(single.value.points[1]!.position[0], 1);
  scratch[0] = 1;
  const again: ReturnType<typeof read> = read([point, point]);
  assert.ok(again.success);
  assert.equal(again.value.points[0]!.position[0], 1);
  assert.equal(reads, 2);
});

test("repeated effectful boundary samples retain warnings and later failures", (): void => {
  const original: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const base: IAutoMovieLoftChain = original.chains[0]!;
  const made: ReturnType<typeof AutoMovieGeometrySolidChain.surface> = AutoMovieGeometrySolidChain.surface(base);
  assert.ok(made.success);
  let calls: number = 0;
  const warning: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "warning", path: "edge",
    reason: "Check contact", value: 0, expected: "a contact", fix: "Inspect contact.",
  };
  const error: IAutoMovieGeometryError = { ...warning, severity: "error" };
  const surface: IAutoMovieSolidSurface = {
    ...made.value,
    point(): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
      ++calls;
      return calls === 1
        ? { success: true, value: [1, 2, 3], warnings: [warning] }
        : { success: false, value: null, errors: [error], warnings: [warning] };
    },
  };
  const publication: IAutoMovieHumanBodyTree.IOutput = {
    body: original.body,
    chains: [{ ...base, orientation: surface.orientation, solid: { surface, stations: [0, 90] } }],
  };
  const point: HumanBodyBoundaryRequest = {
    type: "point", publication, index: 0, point: publication.body.points[0]!,
  };
  const result: ReturnType<typeof sampleOnce> = sampleOnce(publication, [point, point]);
  assert.equal(calls, 2);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors, [error]);
  assert.deepEqual(result.warnings, [warning, warning]);
});

test("invalid point, traversal and chart requests report independent errors", (): void => {
  const publication: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const body: IAutoMovieSolidBody.IPublished = publication.body;
  body.points[1]!.chart[1] = NaN;
  const result: ReturnType<typeof sampleOnce> = sampleOnce(publication, [
    { type: "point", publication, index: 0, point: body.points[2]! },
    { type: "cycle", publication, face: 0, index: 0, role: "domainLoops", cycle: body.faces[0]!.cycles[0]! },
    { type: "point", publication, index: 1, point: body.points[1]! },
  ]);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((e: IAutoMovieGeometryError): string => e.path),
    ["point", "domainLoops", "points[1].chart"]);
});

test("a clean boundary sample does not manufacture an empty warning list", (): void => {
  const publication: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const clean: ReturnType<typeof sampleOnce> = sampleOnce(publication, [
    { type: "point", publication, index: 0, point: publication.body.points[0]! },
  ]);
  assert.ok(clean.success);
  assert.equal(clean.warnings, undefined);
});

test("a prepared reader keeps one surface and preserves the exact sampling contract", (): void => {
  const publication: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const index: number = 2;
  const point: HumanBodyBoundaryRequest = {
    publication, type: "point", index, point: publication.body.points[index]!,
  };
  let retained: IAutoMovieSolidSurface | undefined;
  let calls: number = 0;
  const sample: IHumanBodyBoundarySampler = (
    input: Parameters<IHumanBodyBoundarySampler>[0],
    indices: readonly number[],
    reusable?: ReadonlySet<IAutoMovieSolidSurface>,
  ): ReturnType<IHumanBodyBoundarySampler> => {
    ++calls;
    assert.equal(input.body, publication.body);
    assert.equal(input.surfaces.length, 1);
    const surface: IAutoMovieSolidSurface = input.surfaces[0]!;
    retained ??= surface;
    assert.equal(surface, retained);
    assert.ok(reusable?.has(surface));
    assert.deepEqual(indices, [index, index]);
    return {
      success: true,
      value: indices.map((raw: number): AutoMovieVector3Tuple => {
        const [u, v]: [number, number] = input.body.points[raw]!.chart;
        return ellipse(u, v, 1);
      }),
    };
  };
  const read: ReturnType<typeof prepareHumanBodyBoundary> = prepareHumanBodyBoundary(
    publication, sample, new Set(publication.chains),
  );
  assert.ok(read([]).success);
  assert.equal(read([{ ...point, index: 1 }]).success, false);
  assert.equal(calls, 0);
  const first: ReturnType<typeof read> = read([point, point]);
  assert.ok(first.success);
  first.value.points[0]!.position[0] = NaN;
  const next: ReturnType<typeof read> = read([point, point]);
  assert.ok(next.success);
  assert.equal(calls, 2);
  assert.equal(next.value.points[0]!.source, point.point);
  assert.ok(Number.isFinite(next.value.points[0]!.position[0]));
  const missing: ReturnType<typeof prepareHumanBodyBoundary> = prepareHumanBodyBoundary(
    publication, (): ReturnType<IHumanBodyBoundarySampler> => ({ success: true, value: [] }),
  );
  assert.equal(missing([point]).success, false);
});

test("untrusted callbacks retain independent values and warning-bearing samples always replay", (): void => {
  const original: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const base: IAutoMovieLoftChain = original.chains[0]!;
  const actual: ReturnType<typeof AutoMovieGeometrySolidChain.surface> = AutoMovieGeometrySolidChain.surface(base);
  assert.ok(actual.success);
  const warning: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "warning", path: "edge",
    reason: "Check contact", value: 0, expected: "a contact", fix: "Inspect contact.",
  };
  for (const certified of [false, true]) {
    let calls: number = 0;
    const scratch: AutoMovieVector3Tuple = [1, 0, 0];
    const surface: IAutoMovieSolidSurface = {
      ...actual.value,
      point(): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
        ++calls;
        if (!certified) scratch[0] = calls;
        return certified
          ? { success: true, value: scratch, warnings: [warning] }
          : { success: true, value: scratch };
      },
    };
    const publication: IAutoMovieHumanBodyTree.IOutput = {
      body: original.body,
      chains: [{ ...base, orientation: surface.orientation, solid: { surface, stations: [0, 90] } }],
    };
    const read: ReturnType<typeof prepareHumanBodyBoundary> = prepareHumanBodyBoundary(
      publication, undefined, certified ? new Set(publication.chains) : undefined,
    );
    const point: HumanBodyBoundaryRequest = {
      type: "point", publication, index: 0, point: publication.body.points[0]!,
    };
    const result: ReturnType<typeof read> = read([point, point]);
    assert.ok(result.success);
    assert.equal(calls, 2);
    assert.equal(result.value.points[0]!.position[0], 1);
    assert.equal(result.value.points[1]!.position[0], certified ? 1 : 2);
    assert.deepEqual(result.warnings, certified ? [warning, warning] : undefined);
  }
});

test("a non-finite position is rejected at every demand even for a deterministic supplier", (): void => {
  const original: IAutoMovieHumanBodyTree.IOutput = trim(1);
  const chain: IAutoMovieLoftChain = original.chains[0]!;
  const native: ReturnType<typeof AutoMovieGeometrySolidChain.surface> = AutoMovieGeometrySolidChain.surface(chain);
  assert.ok(native.success);
  const surface: IAutoMovieSolidSurface = {
    ...native.value,
    point(): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
      return { success: true, value: [0, NaN, 0] };
    },
  };
  const publication: IAutoMovieHumanBodyTree.IOutput = {
    body: original.body,
    chains: [{ ...chain, orientation: surface.orientation, solid: { surface, stations: [0, 90] } }],
  };
  const point: HumanBodyBoundaryRequest = {
    type: "point", publication, index: 0, point: publication.body.points[0]!,
  };
  const result: ReturnType<typeof sampleOnce> =
    prepareHumanBodyBoundary(publication, undefined, new Set(publication.chains))([point, point]);
  assert.equal(result.success, false);
  assert.equal(result.errors.length, 2);
});
