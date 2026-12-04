import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMovieModelCrossing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("model crossings", () => {
  test("queries between mesh parts in order and resolves their placed transforms", (): void => {
    function part(id: string, triangles: number[][][]): IAutoMovieModelPart {
      return {
        id,
        name: id,
        material: "skin",
        geometry: {
          type: "mesh",
          mesh: {
            positions: triangles.flat(2),
            indices: triangles.flatMap((_: number[][], t: number): number[] => [
              3 * t,
              3 * t + 1,
              3 * t + 2,
            ]),
            normals: null,
            uvs: null,
            skin: null,
          },
        },
        attachedBone: null,
        transform: null,
      };
    }
    function model(parts: IAutoMovieModelPart[]): IAutoMovieModel {
      return {
        id: "crossing",
        name: "crossing",
        origin: "imported",
        parts,
        materials: [],
        skeleton: null,
        body: null,
        asset: null,
      };
    }
    function entry(
      a: string,
      b: string,
      coplanar: number = 0,
      n: number = 1,
    ): IAutoMovieModelCrossing {
      return {
        part: a,
        other: b,
        triangles: n,
        otherTriangles: n,
        coplanar,
      };
    }
    function pairs(m: IAutoMovieModel, withinParts: boolean = false): string[][] {
      return AutoMovieEngineGeometry.measureModelCrossings(m, {
        withinParts,
      }).map((e: IAutoMovieModelCrossing): string[] => [e.part, e.other]);
    }
    const floor: number[][] = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ];
    const blade: number[][] = [
      [0.25, 0.25, -1],
      [0.25, 0.25, 1],
      [0.75, 0.25, 1],
    ];
    const above: number[][] = [
      [0.25, 0.25, 1],
      [0.25, 0.25, 2],
      [0.75, 0.25, 2],
    ];

    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("floor", [floor]), part("blade", [blade])]),
      ),
      [entry("floor", "blade")],
      "pair",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("floor", [floor]), part("above", [above])]),
      ),
      [],
      "clear",
    );
    assert.deepStrictEqual(
      pairs(
        model([
          part("floor", [floor]),
          part("above", [above]),
          part("blade", [blade]),
        ]),
      ),
      [["floor", "blade"]],
      "three parts",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([
          part("floor", [floor]),
          part("corner", [
            [
              [0.9, 0.9, 0],
              [1.5, 0.9, 0],
              [0.9, 1.5, 0],
            ],
          ]),
        ]),
      ),
      [],
      "bounds only",
    );

    const sphere: IAutoMovieModelPart = {
      ...part("sphere", [floor]),
      geometry: { type: "primitive", shape: { type: "sphere", radius: 1 } },
    };
    assert.deepStrictEqual(
      pairs(model([part("floor", [floor]), sphere, part("blade", [blade])])),
      [["floor", "blade"]],
      "primitive skipped",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("floor", [floor])]),
      ),
      [],
      "one part",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(model([])),
      [],
      "empty",
    );

    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([
          part("floor", [floor]),
          part("flat", [
            [
              [0.5, -0.5, 0],
              [0.5, 0.5, 0],
              [1.5, 0.5, 0],
            ],
          ]),
        ]),
      ),
      [entry("floor", "flat", 2)],
      "coplanar",
    );

    function moved(
      id: string,
      corners: number[][],
      z: number,
    ): IAutoMovieModelPart {
      return {
        ...part(id, [corners]),
        transform: {
          translation: { x: 0, y: 0, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      };
    }
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("floor", [floor]), moved("lowered", above, -1.5)]),
      ),
      [entry("floor", "lowered")],
      "lowered",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("floor", [floor]), moved("raised", blade, 5)]),
      ),
      [],
      "raised",
    );
  });

  test("enables self crossings on request while excluding adjacency-only contacts", (): void => {
    function part(id: string, triangles: number[][][]): IAutoMovieModelPart {
      return {
        id,
        name: id,
        material: "skin",
        geometry: {
          type: "mesh",
          mesh: {
            positions: triangles.flat(2),
            indices: triangles.flatMap((_: number[][], t: number): number[] => [
              3 * t,
              3 * t + 1,
              3 * t + 2,
            ]),
            normals: null,
            uvs: null,
            skin: null,
          },
        },
        attachedBone: null,
        transform: null,
      };
    }
    function model(parts: IAutoMovieModelPart[]): IAutoMovieModel {
      return {
        id: "crossing",
        name: "crossing",
        origin: "imported",
        parts,
        materials: [],
        skeleton: null,
        body: null,
        asset: null,
      };
    }
    function entry(
      a: string,
      b: string,
      coplanar: number = 0,
      n: number = 1,
    ): IAutoMovieModelCrossing {
      return {
        part: a,
        other: b,
        triangles: n,
        otherTriangles: n,
        coplanar,
      };
    }
    function pairs(m: IAutoMovieModel, withinParts: boolean = false): string[][] {
      return AutoMovieEngineGeometry.measureModelCrossings(m, {
        withinParts,
      }).map((e: IAutoMovieModelCrossing): string[] => [e.part, e.other]);
    }
    const floor: number[][] = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ];
    const blade: number[][] = [
      [0.25, 0.25, -1],
      [0.25, 0.25, 1],
      [0.75, 0.25, 1],
    ];

    const skin: IAutoMovieModel = model([part("skin", [floor, blade])]);
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(skin, { withinParts: true }),
      [entry("skin", "skin", 0, 2)],
      "self",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(skin),
      [],
      "self silent by default",
    );
    const hinge: number[][] = [
      [0, 0, 0],
      [1, 0, 0],
      [0.5, -0.5, 0.5],
    ];
    const fan: number[][] = [
      [0, 0, 0],
      [-1, 0, 0.2],
      [-1, -1, 0.2],
    ];
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("skin", [floor, hinge, fan])]),
        { withinParts: true },
      ),
      [],
      "touching",
    );
    const overlap: number[][] = [
      [0.1, 0.1, 0],
      [0.6, 0.1, 0],
      [0.1, 0.6, 0],
    ];
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("skin", [floor, overlap])]),
        { withinParts: true },
      ),
      [entry("skin", "skin", 2, 2)],
      "self coplanar",
    );
    assert.deepStrictEqual(
      pairs(model([part("skin", [floor, blade]), part("other", [blade])]), true),
      [
        ["skin", "skin"],
        ["skin", "other"],
      ],
      "self first",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureModelCrossings(
        model([part("one", [floor])]),
        { withinParts: true },
      ),
      [],
      "single triangle",
    );
  });
});
