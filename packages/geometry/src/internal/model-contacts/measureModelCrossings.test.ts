import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieModel,
  IAutoMovieModelCrossing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { measureModelCrossings } from "./measureModelCrossings";

describe("measureModelCrossings", () => {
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
      return measureModelCrossings(m, {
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
      measureModelCrossings(
        model([part("floor", [floor]), part("blade", [blade])]),
      ),
      [entry("floor", "blade")],
      "pair",
    );
    assert.deepStrictEqual(
      measureModelCrossings(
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
      measureModelCrossings(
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
      measureModelCrossings(
        model([part("floor", [floor])]),
      ),
      [],
      "one part",
    );
    assert.deepStrictEqual(
      measureModelCrossings(model([])),
      [],
      "empty",
    );

    assert.deepStrictEqual(
      measureModelCrossings(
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
      measureModelCrossings(
        model([part("floor", [floor]), moved("lowered", above, -1.5)]),
      ),
      [entry("floor", "lowered")],
      "lowered",
    );
    assert.deepStrictEqual(
      measureModelCrossings(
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
      return measureModelCrossings(m, {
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
      measureModelCrossings(skin, { withinParts: true }),
      [entry("skin", "skin", 0, 2)],
      "self",
    );
    assert.deepStrictEqual(
      measureModelCrossings(skin),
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
      measureModelCrossings(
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
      measureModelCrossings(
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
      measureModelCrossings(
        model([part("one", [floor])]),
        { withinParts: true },
      ),
      [],
      "single triangle",
    );
  });

  test("prepares each part crossing hierarchy once across many overlapping non-crossing shells", (): void => {
    const shellCount: number = 8;
    let positionReads: number = 0;
    const parts: IAutoMovieModelPart[] = Array.from({ length: shellCount }, (_, i) => {
      const z: number = i * 0.5;
      const positions: number[] = [
        0, 0, z, 2, 0, z, 0, 2, z,
        0, 0, z + 4, 2, 0, z + 4, 0, 2, z + 4,
      ];
      Object.defineProperty(positions, 0, {
        get(): number {
          ++positionReads;
          return 0;
        },
      });
      return {
        id: `shell_${i}`,
        name: `shell_${i}`,
        material: "skin",
        geometry: {
          type: "mesh",
          mesh: { positions, indices: [0, 1, 2, 3, 4, 5], normals: null, uvs: null, skin: null },
        },
        attachedBone: null,
        transform: null,
      };
    });
    const crossings = measureModelCrossings({
      id: "shells",
      name: "shells",
      origin: "imported",
      parts,
      materials: [],
      body: null,
      asset: null,
    });
    assert.deepStrictEqual(crossings, []);
    // Old measureModelCrossings rebuilt crossing hierarchies on every pair in both directions (> 200 reads);
    // preparing once per part and gating via symmetric crosses() reads positions[0] <= 3 * shellCount times.
    assert.ok(positionReads <= 3 * shellCount, `expected <= ${3 * shellCount} positions[0] reads, got ${positionReads}`);
  });
});
