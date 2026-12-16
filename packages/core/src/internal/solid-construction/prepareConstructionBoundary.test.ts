import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreViewLoft } from "../../geometry/loft/AutoMovieCoreViewLoft";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import type { IConstructionBoundary } from "./IConstructionBoundary";
import type { IConstructionOutput } from "./IConstructionOutput";
import type { IConstructionBoundaryReader } from "./IConstructionBoundaryReader";
import { partConstructionViews } from "./partConstructionViews";
import { prepareConstructionBoundary } from "./prepareConstructionBoundary";
import { queryConstruction } from "./queryConstruction";
import { realizeConstruction } from "./realizeConstruction";

test("a changed cut moves the post rail while a moved frame invalidates even an identical chart", (): void => {
  const tree: IAutoMovieConstructionNode = ConstructionShapes.assembly(1, "left");
  assert.ok(tree.type === "join" && tree.host.type === "join");
  const joint: IAutoMovieConstructionNode = tree.host.host;
  assert.ok(joint.type === "join" && joint.host.type === "view" && joint.part.type === "view");
  const { host, part } = joint;
  assert.ok(part.axis.type === "straight");
  const beam: ReturnType<typeof partConstructionViews> = partConstructionViews(host);
  const post: ReturnType<typeof partConstructionViews> = partConstructionViews(part);
  const shifted: ReturnType<typeof partConstructionViews> = partConstructionViews({
    ...part, axis: { ...part.axis, origin: { x: 0.001, y: 0, z: 0 } },
  });
  assert.ok(beam.success && post.success && shifted.success);
  const root: typeof joint = {
    ...joint,
    host: { type: "source", name: host.name, source: "beam" } satisfies IAutoMovieConstructionSource,
    part: { type: "source", name: part.name, source: "post" } satisfies IAutoMovieConstructionSource,
  };
  let calls: number = 0;
  function observe(surface: IAutoMovieSolidSurface): IAutoMovieSolidSurface {
    return {
      ...surface,
      point(u: number, v: number): ReturnType<typeof solidSurfacePoint> {
        ++calls;
        return solidSurfacePoint(surface, u, v);
      },
    };
  }
  const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map();
  for (const input of [beam.value, post.value, shifted.value]) {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(input);
    assert.ok(loft.surface);
    const surface: IAutoMovieSolidSurface = observe(loft.surface);
    // A borrowed evaluator can close over application-only material data.
    // Capturing an authority must neither enumerate nor copy that payload.
    Object.defineProperty(surface, "material", {
      enumerable: true, get(): never { throw new Error("unrequested material"); },
    });
    lofts.set(input, { ...loft, surface: Object.freeze(surface) });
  }
  const fixed: IAutoMovieViewPart = beam.value;
  function publish(input: IAutoMovieViewPart, width: number, mesh: boolean = false): IConstructionBoundary {
    const output: IConstructionOutput = queryConstruction({
      name: "joint", root: { ...root, partWidth: { type: "chord", value: width } },
    }, {
      chord: 0.001, lofts,
      sources: new Map([["beam", fixed], ["post", input]]),
    }, { samples: [], body: mesh ? ["boundary", "mesh"] : ["boundary"] });
    const { boundary, realization } = output;
    assert.ok(boundary && realization);
    assert.equal(realization.mesh !== null, mesh);
    assert.deepEqual(realization.diagnostics, []);
    assert.equal(boundary.body.points.length, 96);
    assert.notEqual(boundary.surfaces, realization.surfaces);
    assert.equal(boundary.surfaces[0], lofts.get(fixed)!.surface);
    assert.equal(boundary.surfaces[1], lofts.get(input)!.surface);
    realization.surfaces.length = 0;
    realization.body.points.length = 0;
    realization.body.faces.length = 0;
    return boundary;
  }
  const first: IConstructionBoundary = publish(post.value, 0.005);
  const drawn: IConstructionBoundary = publish(post.value, 0.005, true);
  assert.deepEqual(drawn.body, first.body);
  const cut: IConstructionBoundary = publish(post.value, 0.004);
  const moved: IConstructionBoundary = publish(shifted.value, 0.005);
  const indices: number[] = first.body.points.map((_, index: number): number => index);
  // Each incident blend cycle owns its own chart, but uses existing point
  // indices whose positions are evaluated by the cylindrical sources.
  const blend: typeof first.body.faces[number] | undefined = first.body.faces.find((face) => face.chain === joint.name);
  assert.ok(blend && blend.cycles.length === 2);
  assert.deepEqual(new Set(blend.cycles.flatMap((cycle) => cycle.points)), new Set(indices));
  const read: IConstructionBoundaryReader = prepareConstructionBoundary();
  function sample(
    publication: IConstructionBoundary,
    expectedCalls: number,
  ): AutoMovieVector3Tuple[] {
    calls = 0;
    const result: ReturnType<IConstructionBoundaryReader> =
      read(publication, indices, new Set(publication.surfaces));
    assert.ok(result.success);
    assert.equal(calls, expectedCalls);
    for (const [index, position] of result.value.entries()) {
      const source: typeof publication.body.points[number] = publication.body.points[index]!;
      if (source.chain === "beam")
        assert.ok(nclose(Math.hypot(position[1], position[2]), 30, 1e-9));
      else {
        assert.equal(source.chain, "post");
        assert.ok(nclose(Math.hypot(position[0] - (publication === moved ? 1 : 0), position[1]), 15, 1e-9));
      }
    }
    return result.value;
  }
  const initial: AutoMovieVector3Tuple[] = sample(first, 96);
  initial[0]![0] += 12;
  assert.notDeepEqual(sample(first, 0), initial);
  const detached: AutoMovieVector3Tuple[] = sample(drawn, 0);
  assert.deepEqual(detached, sample(first, 0));
  sample(cut, 48);
  const baseline: AutoMovieVector3Tuple[] = sample(first, 48);
  const changed: AutoMovieVector3Tuple[] = sample(moved, 96);
  for (const i of indices)
    if (first.body.points[i]!.chain === "post") {
      assert.deepEqual(first.body.points[i]!.chart, moved.body.points[i]!.chart);
      assert.ok(nclose(changed[i]![0] - baseline[i]![0], 1, 1e-9));
    }
});

test("a repeated selection indexes an immutable surface list once and rebinds a replacement", (): void => {
  const source: IAutoMovieConstructionRealization.IWithoutSkin = realizeConstruction({
    name: "post",
    root: ConstructionShapes.cylinder("post", ConstructionShapes.DOWN, 0.015, 0.08),
  }, { chord: 0.001, skin: false });
  let names: number = 0;
  const surface: IAutoMovieSolidSurface = {
    ...source.surfaces[0]!,
    get name(): string { ++names; return "post"; },
  };
  const publication: IConstructionBoundary = {
    surfaces: [surface],
    body: { ...source.body, points: [{ chain: "post", chart: [10, 0] }] },
  };
  const read: IConstructionBoundaryReader = prepareConstructionBoundary();
  const reusable: ReadonlySet<IAutoMovieSolidSurface> = new Set([surface]);
  assert.ok(read(publication, [0], reusable).success);
  const first: number = names;
  assert.ok(first > 0);
  assert.ok(read(publication, [0, 0], reusable).success);
  assert.equal(names, first);
  assert.ok(!read({ ...publication, surfaces: [surface, surface] }, [0], reusable).success);
  const rejected: number = names;
  assert.ok(read(publication, [0], reusable).success);
  assert.equal(names, rejected);
});

test("an interrupted trim cannot replace the last accepted facts or cache unknown callbacks", (): void => {
  const source: IAutoMovieConstructionRealization.IWithoutSkin = realizeConstruction({
    name: "post",
    root: ConstructionShapes.cylinder("post", ConstructionShapes.DOWN, 0.015, 0.08),
  }, { chord: 0.001, skin: false });
  const read: IConstructionBoundaryReader = prepareConstructionBoundary();
  const events: number[] = [];
  const authority: IAutoMovieSolidSurface = {
    ...source.surfaces[0]!,
    point(u: number, v: number): ReturnType<typeof solidSurfacePoint> {
      events.push(u);
      if (u < 0) return refuseGeometry("surface", "refused station");
      if (u === 9) return { success: true, value: [u, v, NaN] };
      if (u === 5)
        return {
          success: true, value: [u, v, 0],
          warnings: [{ ...refuseGeometry("surface", "station warning").errors[0]!, severity: "warning" }],
        };
      return { success: true, value: [u, v, 0] };
    },
  };
  const reusable: ReadonlySet<IAutoMovieSolidSurface> = new Set([authority]);
  function edit(u: number): IAutoMovieConstructionRealization.IWithoutSkin {
    return {
      ...source, surfaces: [authority],
      body: { ...source.body, points: [
        { chain: "post", chart: [u, 0] }, { chain: "post", chart: [-1, 0] },
        { chain: "absent", chart: [0, 0] },
      ] },
    };
  }
  assert.deepEqual(read(edit(0), [], reusable).value, []);
  const initial: ReturnType<IConstructionBoundaryReader> = read(edit(0), [0, 0], reusable);
  assert.ok(initial.success);
  assert.notEqual(initial.value[0], initial.value[1]);
  const rejected: ReturnType<IConstructionBoundaryReader> = read(edit(3), [0, 1, 2, 4], reusable);
  assert.ok(!rejected.success);
  assert.deepEqual(rejected.errors.map((error) => error.reason), [
    "refused station", "Missing boundary authority", "No such boundary point",
  ]);
  const ambiguous: ReturnType<IConstructionBoundaryReader> = read({
    ...edit(2), surfaces: [authority, authority],
  }, [0], reusable);
  assert.ok(!ambiguous.success);
  assert.match(ambiguous.errors[0]!.reason, /Ambiguous/);
  assert.ok(read(edit(0), [0], reusable).success);
  assert.deepEqual(events, [0, 3, -1]);
  assert.ok(read(edit(-0), [0], reusable).success);
  assert.ok(read(edit(-0), [0, 0]).success);
  assert.deepEqual(events, [0, 3, -1, -0, -0, -0]);
  events.length = 0;
  const warned: ReturnType<IConstructionBoundaryReader> = read(edit(5), [0, 0], reusable);
  assert.ok(warned.success);
  assert.deepEqual(warned.warnings?.map((item): string => item.reason), ["station warning", "station warning"]);
  const outer: ReturnType<IConstructionBoundaryReader> = read({
    ...edit(3),
    get surfaces(): IAutoMovieSolidSurface[] {
      assert.ok(read(edit(2), [0], reusable).success);
      return [authority];
    },
  }, [0], reusable);
  assert.ok(outer.success);
  assert.equal(outer.value[0]![0], 3);
  assert.ok(read(edit(2), [0], reusable).success);
  assert.deepEqual(events, [5, 5, 2, 3]);
  for (const u of [NaN, Infinity, -Infinity, 9]) {
    const malformed: ReturnType<IConstructionBoundaryReader> = read(edit(u), [0], reusable);
    assert.ok(!malformed.success);
    assert.equal(malformed.errors[0]!.reason,
      u === 9 ? "Nonfinite boundary position" : "Nonfinite boundary chart");
  }
  assert.ok(read(edit(2), [0], reusable).success);
  assert.deepEqual(events, [5, 5, 2, 3, 9]);
});
