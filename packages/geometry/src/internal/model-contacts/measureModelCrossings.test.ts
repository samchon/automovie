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

  test("preserves exact declaration and withinParts order under sweep-and-prune with O(P) disjoint reads", (): void => {
    const triPart = (id: string, triangles: number[][][]): IAutoMovieModelPart => ({
      id,
      name: id,
      material: "skin",
      geometry: {
        type: "mesh",
        mesh: {
          positions: triangles.flat(2),
          indices: triangles.flatMap((_, t) => [3 * t, 3 * t + 1, 3 * t + 2]),
          normals: null,
          uvs: null,
          skin: null,
        },
      },
      attachedBone: null,
      transform: null,
    });
    const shift = (dx: number, dy: number, dz: number, tris: number[][][]): number[][][] =>
      tris.map((tri) => tri.map(([x, y, z]) => [x! + dx, y! + dy, z! + dz]));
    const floor: number[][] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    const blade: number[][] = [[0.25, 0.25, -1], [0.25, 0.25, 1], [0.75, 0.25, 1]];
    // Parts placed in reverse spatial order along x with self-crossing and cross-pair hits.
    const ordered = measureModelCrossings(
      {
        id: "ordered",
        name: "ordered",
        origin: "imported",
        parts: [
          triPart("far_self", shift(20, 0, 0, [floor, blade])),
          triPart("mid_a", shift(10, 0, 0, [floor])),
          triPart("near_a", shift(0, 0, 0, [floor])),
          triPart("far_other", shift(20, 0, 0, [blade])),
          triPart("mid_b", shift(10, 0, 0, [blade])),
          triPart("near_b", shift(0, 0, 0, [blade])),
        ],
        materials: [],
        body: null,
        asset: null,
      },
      { withinParts: true },
    );
    assert.deepStrictEqual(
      ordered.map((e) => [e.part, e.other]),
      [
        ["far_self", "far_self"],
        ["far_self", "far_other"],
        ["mid_a", "mid_b"],
        ["near_a", "near_b"],
      ],
    );

    // Disjoint parts spaced along each axis (x, y, z) read positions[0] once per part (bounds only).
    for (const axis of [0, 1, 2] as const) {
      let reads: number = 0;
      const count: number = 64;
      const parts: IAutoMovieModelPart[] = Array.from({ length: count }, (_, i) => {
        const d: number = i * 4;
        const dx: number = axis === 0 ? d : 0;
        const dy: number = axis === 1 ? d : 0;
        const dz: number = axis === 2 ? d : 0;
        const positions: number[] = [dx, dy, dz, dx + 1, dy, dz, dx, dy + 1, dz];
        Object.defineProperty(positions, 0, {
          get(): number {
            ++reads;
            return dx;
          },
        });
        return {
          id: `p_${axis}_${i}`,
          name: `p_${axis}_${i}`,
          material: "skin",
          geometry: {
            type: "mesh",
            mesh: { positions, indices: [0, 1, 2], normals: null, uvs: null, skin: null },
          },
          attachedBone: null,
          transform: null,
        };
      });
      assert.deepStrictEqual(
        measureModelCrossings({ id: "row", name: "row", origin: "imported", parts, materials: [], body: null, asset: null }),
        [],
      );
      assert.equal(reads, count, `axis=${axis}: expected 1 bounds read per part, got ${reads}`);
    }
  });
});
