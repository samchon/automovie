import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { AutoMovieGeometryCurveAssembly64 } from "../../../geometry/curve/AutoMovieGeometryCurveAssembly64";

const identity = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;
const frames: IAutoMovieCurveHierarchyFrame64[] = [
  { bone: "spine", parent: null, rotation: identity, translationMm: [0, 0, 0] },
  { bone: "skull", parent: "spine", rotation: identity, translationMm: [0, 0, 10] },
];
const neck: IAutoMovieCurveBoundaryEdge64 = {
  id: "neck",
  ownerRegion: "trunk",
  ownerBone: "spine",
  consumerRegion: "head",
  consumerBone: "skull",
};

function boundary(id: string): IAutoMovieCurveBoundary64 {
  const span = [
    [1, 0, 0],
    [1, 1, 0],
    [-1, 1, 0],
    [-1, 0, 0],
  ] as IAutoMovieCurveBoundary64["fullJ"][number];
  return {
    id,
    section: {
      type: "cubicBezier",
      name: id,
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [1],
      spans: [span],
    },
    fullJ: [span],
    longitudinalUnit: "mm",
    longitudinalAxis: [0, 0, 1],
  };
}

type Region = AutoMovieGeometryCurveAssembly64.IRegionResult & {
  upstream: string[];
};

function factory(
  region: string,
  owned: { bone: string; id: string }[],
  calls: string[],
): AutoMovieGeometryCurveAssembly64.IFactory<Region> {
  return {
    region,
    construct: (_context, upstream) => {
      calls.push(region);
      return {
        upstream: [...upstream.keys()],
        boundaries: owned.map(({ bone, id }) => ({ bone, value: boundary(id) })),
      };
    },
  };
}

describe("generate", () => {
  test("runs each owner before its consumer and hands over the publication", () => {
    const calls: string[] = [];
    const result = AutoMovieGeometryCurveAssembly64.generate<Region>({
      frames,
      edges: [neck],
      factories: [
        factory("head", [], calls),
        factory("trunk", [{ bone: "spine", id: "neck" }], calls),
      ],
    });
    assert.deepStrictEqual(calls, ["trunk", "head"]);
    assert.deepStrictEqual(result.regions.get("head")!.upstream, ["neck"]);
    assert.deepStrictEqual(result.operators.get("neck")!.value, boundary("neck"));
    assert.equal(result.operators.get("neck")!.edge.id, "neck");
  });
  test("orders a graph as passes over its list do, and reads each edge a fixed number of times", () => {
    // Every region needs its two neighbours above, so the declared order is the slowest one.
    const count: number = 40;
    const names: string[] = Array.from({ length: count }, (_, k) => `r${k}`);
    const links: [number, number][] = names.flatMap((_, k): [number, number][] =>
      [k + 1, k + 7].filter((owner) => owner < count).map((owner) => [owner, k]));
    // Some regions are declared out of that order, so that a pass takes more than one.
    const declared: number[] = names.map((_, k) => (k * 17) % count);
    let reads: number = 0;
    const edges: IAutoMovieCurveBoundaryEdge64[] = links.map(([owner, consumer]) => ({
      id: `${owner}-${consumer}`,
      ownerRegion: names[owner]!,
      ownerBone: "spine",
      get consumerRegion(): string {
        ++reads;
        return names[consumer]!;
      },
      consumerBone: "skull",
    }));
    const calls: string[] = [];
    AutoMovieGeometryCurveAssembly64.generate<Region>({
      frames, edges,
      factories: declared.map((k) => factory(names[k]!, links
        .filter(([owner]) => owner === k)
        .map(([owner, consumer]) => ({ bone: "spine", id: `${owner}-${consumer}` })), calls)),
    });
    const passes: string[] = [];
    let visits: number = 0;
    while (passes.length < count)
      for (const k of declared) {
        visits += links.length;
        if (!passes.includes(names[k]!) && links.every(([owner, consumer]) =>
          consumer !== k || passes.includes(names[owner]!)))
          passes.push(names[k]!);
      }
    assert.deepStrictEqual(calls, passes);
    assert.ok(reads <= 8 * edges.length, `${reads} reads of ${edges.length} edges`);
    assert.ok(visits > 8 * 8 * edges.length);
  });
  test("refuses empty or repeated regions and edges without factories", () => {
    const calls: string[] = [];
    assert.throws(
      () => AutoMovieGeometryCurveAssembly64.generate<Region>({ frames, edges: [], factories: [factory("", [], calls)] }),
      /Unique regional factories/,
    );
    assert.throws(
      () =>
        AutoMovieGeometryCurveAssembly64.generate<Region>({
          frames,
          edges: [],
          factories: [factory("a", [], calls), factory("a", [], calls)],
        }),
      /Unique regional factories/,
    );
    assert.throws(
      () => AutoMovieGeometryCurveAssembly64.generate<Region>({ frames, edges: [neck], factories: [factory("trunk", [], calls)] }),
      /both actual factories/,
    );
    assert.deepStrictEqual(calls, []);
  });
  test("refuses a factory that omits an owned boundary", () => {
    assert.throws(
      () =>
        AutoMovieGeometryCurveAssembly64.generate<Region>({
          frames,
          edges: [neck],
          factories: [factory("trunk", [], []), factory("head", [], [])],
        }),
      /publish every owned boundary exactly once/,
    );
  });
  test("refuses cyclic owner dependencies", () => {
    const back: IAutoMovieCurveBoundaryEdge64 = {
      id: "back",
      ownerRegion: "head",
      ownerBone: "skull",
      consumerRegion: "trunk",
      consumerBone: "spine",
    };
    assert.throws(
      () =>
        AutoMovieGeometryCurveAssembly64.generate<Region>({
          frames,
          edges: [neck, back],
          factories: [factory("trunk", [], []), factory("head", [], [])],
        }),
      /Cyclic or unresolved/,
    );
  });
});
