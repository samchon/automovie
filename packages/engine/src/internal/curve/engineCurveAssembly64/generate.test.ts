import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import type { AutoMovieEngineCurveAssembly64 } from "../../../geometry/AutoMovieEngineCurveAssembly64";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { generate } from "./generate";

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

type Region = AutoMovieEngineCurveAssembly64.IRegionResult & {
  upstream: string[];
};

function factory(
  region: string,
  owned: { bone: string; id: string }[],
  calls: string[],
): AutoMovieEngineCurveAssembly64.IFactory<Region> {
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
    const result = generate<Region>({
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
  test("refuses empty or repeated regions and edges without factories", () => {
    const calls: string[] = [];
    assert.throws(
      () => generate<Region>({ frames, edges: [], factories: [factory("", [], calls)] }),
      /Unique regional factories/,
    );
    assert.throws(
      () =>
        generate<Region>({
          frames,
          edges: [],
          factories: [factory("a", [], calls), factory("a", [], calls)],
        }),
      /Unique regional factories/,
    );
    assert.throws(
      () => generate<Region>({ frames, edges: [neck], factories: [factory("trunk", [], calls)] }),
      /both actual factories/,
    );
    assert.deepStrictEqual(calls, []);
  });
  test("refuses a factory that omits an owned boundary", () => {
    assert.throws(
      () =>
        generate<Region>({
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
        generate<Region>({
          frames,
          edges: [neck, back],
          factories: [factory("trunk", [], []), factory("head", [], [])],
        }),
      /Cyclic or unresolved/,
    );
  });
});
