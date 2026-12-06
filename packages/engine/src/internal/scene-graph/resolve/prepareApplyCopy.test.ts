import type {
  IAutoMovieCopyDriver,
  IAutoMovieNode,
  IAutoMovieSampledChannel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "../../../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyCopy } from "./prepareApplyCopy";

const copy: IAutoMovieCopyDriver = {
  type: "copy",
  owner: "owner",
  source: "source",
  translation: true,
  rotation: false,
  scale: false,
  influence: 0.5,
};

function group(id: string, transform: IAutoMovieTransform): IAutoMovieNode {
  return {
    id,
    name: null,
    parent: null,
    kind: "group",
    transform,
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
}

function sample(
  node: string,
  path: "translation" | "rotation" | "scale",
  value: number[],
): IAutoMovieSampledChannel {
  return { channel: { kind: "node", node, path }, value };
}

describe("prepared copy driver", () => {
  test("blends sampled or rest values only for enabled components", () => {
    const nodes = new Map([
      ["owner", group("owner", IDENTITY_TRANSFORM)],
      [
        "source",
        group("source", {
          ...IDENTITY_TRANSFORM,
          translation: { x: 10, y: 20, z: 30 },
          rotation: { x: 0, y: 0, z: 1, w: 0 },
        }),
      ],
    ]);
    const apply = prepareApplyCopy({ ...copy, rotation: true }, nodes);
    const untouched = sample("owner", "scale", [2, 3, 4]);
    const sampled = new Map([
      ["node:owner:translation", sample("owner", "translation", [2, 4, 6])],
      ["node:owner:scale", untouched],
    ]);

    apply(sampled);
    assert.deepEqual(sampled.get("node:owner:translation")?.value, [6, 12, 18]);
    // Half of a 180-degree rotation about Z has sin(45°) and cos(45°).
    const rotation = sampled.get("node:owner:rotation");
    const half = Math.SQRT1_2;
    assert.deepEqual(rotation?.channel, {
      kind: "node",
      node: "owner",
      path: "rotation",
    });
    assert.equal(rotation?.value.length, 4);
    for (const [index, expected] of [0, 0, half, half].entries())
      assert.ok(Math.abs(rotation!.value[index]! - expected) < 1e-12);
    assert.equal(sampled.get("node:owner:scale"), untouched);
    assert.equal(sampled.size, 3);
  });

  test("prepares rest once and reads current samples on every call", () => {
    let ownerReads = 0;
    let sourceReads = 0;
    function tracked(id: string, x: number, read: () => void): IAutoMovieNode {
      return {
        ...group(id, IDENTITY_TRANSFORM),
        get transform(): IAutoMovieTransform {
          read();
          return {
            ...IDENTITY_TRANSFORM,
            translation: { x, y: 0, z: 0 },
          };
        },
      };
    }
    const apply = prepareApplyCopy(
      copy,
      new Map([
        [
          "owner",
          tracked("owner", 2, () => {
            ownerReads++;
          }),
        ],
        [
          "source",
          tracked("source", 6, () => {
            sourceReads++;
          }),
        ],
      ]),
    );
    assert.deepEqual([ownerReads, sourceReads], [1, 1]);

    const first = new Map([
      ["node:owner:translation", sample("owner", "translation", [4, 0, 0])],
      ["node:source:translation", sample("source", "translation", [12, 0, 0])],
    ]);
    apply(first);
    assert.deepEqual(first.get("node:owner:translation")?.value, [8, 0, 0]);
    assert.deepEqual([ownerReads, sourceReads], [1, 1]);

    const rest = new Map<string, IAutoMovieSampledChannel>();
    apply(rest);
    assert.deepEqual(rest.get("node:owner:translation")?.value, [4, 0, 0]);
    assert.deepEqual([ownerReads, sourceReads], [1, 1]);
    const different = new Map([
      ["node:owner:translation", sample("owner", "translation", [0, 0, 0])],
      ["node:source:translation", sample("source", "translation", [2, 0, 0])],
    ]);
    apply(different);
    const repeated = new Map<string, IAutoMovieSampledChannel>();
    apply(repeated);
    assert.deepEqual(different.get("node:owner:translation")?.value, [1, 0, 0]);
    assert.deepEqual(repeated.get("node:owner:translation")?.value, [4, 0, 0]);
    assert.deepEqual([ownerReads, sourceReads], [1, 1]);
  });

  test("admits both influence endpoints and skips disabled components", () => {
    const owner = group("owner", {
      ...IDENTITY_TRANSFORM,
      scale: { x: 2, y: 4, z: 6 },
    });
    const source = group("source", {
      ...IDENTITY_TRANSFORM,
      scale: { x: 6, y: 8, z: 10 },
    });
    const nodes = new Map([["owner", owner], ["source", source]]);
    for (const [influence, expected] of [
      [0, [2, 4, 6]],
      [1, [6, 8, 10]],
    ] as const) {
      const sampled = new Map<string, IAutoMovieSampledChannel>();
      const apply = prepareApplyCopy(
        { ...copy, translation: false, scale: true, influence },
        nodes,
      );
      apply(sampled);
      assert.deepEqual(sampled.get("node:owner:scale")?.value, expected);
    }

    const sampled = new Map<string, IAutoMovieSampledChannel>();
    prepareApplyCopy({ ...copy, translation: false }, new Map())(sampled);
    assert.equal(sampled.size, 0);
    for (const influence of [-0.25, 1.25]) {
      const invalid = prepareApplyCopy(
        { ...copy, translation: false, influence },
        new Map(),
      );
      assert.throws(
        () => invalid(sampled),
        /copy driver influence must be between 0 and 1/,
      );
    }
  });

  test("refuses missing nodes and malformed sampled widths", () => {
    const nodes = new Map([
      ["owner", group("owner", IDENTITY_TRANSFORM)],
      ["source", group("source", IDENTITY_TRANSFORM)],
    ]);
    for (const role of ["owner", "source"]) {
      const supplied = new Map(nodes);
      supplied.delete(role);
      const apply = prepareApplyCopy(copy, supplied);
      assert.throws(
        () => apply(new Map()),
        new RegExp(`copy driver ${role} node "${role}" was not provided`),
      );
    }
    const invalidTranslation = new Map([
      ["node:owner:translation", sample("owner", "translation", [1, 2])],
    ]);
    assert.throws(
      () => prepareApplyCopy(copy, nodes)(invalidTranslation),
      /copy driver owner translation value must contain exactly 3 entries/,
    );
    const invalidRotation = new Map([
      ["node:source:rotation", sample("source", "rotation", [0, 0, 1])],
    ]);
    assert.throws(
      () =>
        prepareApplyCopy({ ...copy, translation: false, rotation: true }, nodes)(
          invalidRotation,
        ),
      /copy driver source rotation value must contain exactly 4 entries/,
    );
  });
});
