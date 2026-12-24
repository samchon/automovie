import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieRenderSubject,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSemanticMaskError,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { modelsFixture } from "../internal/test/engine/modelsFixture";
import { sceneFixture } from "../internal/test/engine/sceneFixture";
import { AutoMovieFilmRenderSemanticMask } from "./AutoMovieFilmRenderSemanticMask";
import { AutoMovieFilmSemanticMaskColors } from "./AutoMovieFilmSemanticMaskColors";

interface ISemanticMaskVerificationCase {
  input: unknown;
  kind: IAutoMovieSemanticMaskError["kind"];
  path: string;
}

/** The five-node tower scene with its box models. */
function subject(): IAutoMovieRenderSubject {
  return {
    scene: sceneFixture(),
    models: modelsFixture(),
  };
}

function maskOf(input: IAutoMovieRenderSubject = subject()): IAutoMovieSemanticMask {
  const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask(input);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("AutoMovieFilmRenderSemanticMask", (): void => {
  /**
   * `deriveSemanticMask` gives every drawable of a render subject its own colour
   * under its own id, so a pixel can be read back as the thing it shows.
   *
   * Scenarios, on the tower scene of five nodes:
   *
   * 1. The mask is of protocol `automovie.semantic-mask.v2` on a black background.
   * 2. The mask has five entries in ascending id order and five distinct colours.
   * 3. The same subject gives the same digest; a scene of six nodes gives a mask of
   *    six entries and another digest.
   * 4. Two nodes of one id are two claimants of one semantic id and are refused.
   */
  test("deriveSemanticMask gives every drawable of a render subject its own colour under its own id, so a pixel can be read back as the thing it shows", (): void => {
    const mask: IAutoMovieSemanticMask = maskOf();
    assert.deepEqual([mask.protocol, mask.background], ["automovie.semantic-mask.v2", "#000000"], "protocol and background");
    const ids: string[] = mask.entries.map(
      (entry: IAutoMovieSemanticMaskEntry): string => entry.id,
    );
    assert.ok(ids.length === 5 &&
        ids.every(
          (id: string, index: number): boolean =>
            index === 0 || ids[index - 1]! < id,
        ) &&
        new Set(
          mask.entries.map((entry: IAutoMovieSemanticMaskEntry): string =>
            JSON.stringify(entry.color),
          ),
        ).size === 5, "five entries, sorted, each in its own colour");
    const grown: IAutoMovieSemanticMask =
      maskOf({
        scene: sceneFixture({ extra: true }),
        models: modelsFixture(),
      });
    assert.ok(maskOf()
        .digest === mask.digest &&
        grown.entries.length === 6 &&
        grown.digest !== mask.digest, "a stable digest and a larger mask");
    const duplicate = sceneFixture().nodes[0]!;
    const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask({
      scene: { ...sceneFixture(), nodes: [duplicate, duplicate] },
      models: modelsFixture(),
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    const error = result.errors[0];
    assert.ok(error?.kind === "duplicate-identity");
    assert.equal(error.semanticId, `node:${duplicate.id}`);
  });

  test("a formation has a colour of its own beside the nodes of the scene, and so has each member but its heroes", (): void => {
    const formations = [
      { id: "guard", count: 3, heroes: [{ slot: 1, actor: "captain" }] }, { id: "crowd", count: 0, heroes: [] },
    ] as unknown as IAutoMovieRenderSubject["formations"];
    const entries = maskOf({ ...subject(), formations }).entries;
    assert.deepEqual(entries.filter(({ kind }) => kind === "formation").map(({ nodes }) => nodes), [["formation:crowd"], ["formation:guard"]]);
    assert.deepEqual(entries.filter(({ kind }) => kind === "formation-slot").map(({ id, owner, nodes, slot }) => ({ id, owner, nodes, slot })), [
      { id: "formation-slot:guard#0", owner: "formation:guard", nodes: [], slot: { instanceSet: "guard", index: 0 } },
      { id: "formation-slot:guard#2", owner: "formation:guard", nodes: [], slot: { instanceSet: "guard", index: 2 } },
    ]);
    assert.equal(new Set(entries.map(({ color }) => JSON.stringify(color))).size, 9);
  });

  test("the particles of an effect have a colour of their own", (): void => {
    const effects = [{ id: "ash", zone: "crater", kind: "volcanic ash" }] as unknown as IAutoMovieRenderSubject["effects"];
    const entry = maskOf({ ...subject(), effects }).entries.find(({ id }) => id === "effect:ash");
    assert.deepEqual([entry?.kind, entry?.label, entry?.owner, entry?.nodes], ["effect", "volcanic ash", null, ["effect:crater:ash"]]);
  });

  test("a drawable of any kind has a colour of its own under its own id", (): void => {
    const drawables: IAutoMovieRenderSubject["drawables"] = [{ id: "smoke:chimney", kind: "smoke", label: "grey",
      owner: "node:house", nodes: ["smoke:chimney"], materials: [], cost: null }];
    const entries = maskOf({ ...subject(), drawables }).entries;
    const entry = entries.find(({ id }) => id === "smoke:chimney");
    assert.deepEqual([entry?.kind, entry?.label, entry?.owner, entry?.nodes], ["smoke", "grey", "node:house", ["smoke:chimney"]]);
    assert.equal(new Set(entries.map(({ color }) => JSON.stringify(color))).size, 6);
  });

  test("admits the palette limit and reports the budget required beyond it", (): void => {
    const limit: number = AutoMovieFilmSemanticMaskColors;
    const required: number = limit + 1;
    assert.ok(AutoMovieFilmRenderSemanticMask.admitAutoMovieSemanticMaskCapacity(limit).success);
    const result = AutoMovieFilmRenderSemanticMask.admitAutoMovieSemanticMaskCapacity(required);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    const error = result.errors[0];
    assert.ok(error !== undefined);
    assert.equal(error.kind, "capacity");
    assert.equal(error.required, required);
    assert.equal(error.limit, limit);
  });

  function forest(count: number): IAutoMovieRenderSubject {
    // The mask reads the identity and the size of a set, and nothing of its layout.
    return { ...subject(), instanceSets: [{ id: "forest", count } as IAutoMovieCompiledInstanceSet] };
  }

  test("gives each tree of a large forest its own colour and keeps the other colours", (): void => {
    const mask: IAutoMovieSemanticMask = maskOf(forest(100_000));
    // Five nodes, the set and its trees.
    assert.equal(mask.entries.length, 100_006);
    const colors: Set<string> = new Set(mask.entries.map((entry): string => entry.color));
    assert.equal(colors.size, 100_006);
    assert.ok(!colors.has("#000000"));
    assert.deepEqual(mask.unaddressed, []);
    const nodes: Map<string, string> = new Map(maskOf().entries.map((entry): [string, string] => [entry.id, entry.color]));
    for (const { id, color } of maskOf(forest(1)).entries) assert.equal(nodes.get(id) ?? color, color);
  });

  test("addresses a set by the group it is drawn under and a member by its slot", (): void => {
    const entries: IAutoMovieSemanticMaskEntry[] = maskOf(forest(2)).entries.filter(({ id }): boolean => id.startsWith("instance-"));
    assert.deepEqual(
      entries.map(({ id, owner, nodes, slot }) => ({ id, owner, nodes, slot })),
      [
        { id: "instance-set:forest", owner: null, nodes: ["instance-set:forest"], slot: null },
        { id: "instance-slot:forest#0", owner: "instance-set:forest", nodes: [], slot: { instanceSet: "forest", index: 0 } },
        { id: "instance-slot:forest#1", owner: "instance-set:forest", nodes: [], slot: { instanceSet: "forest", index: 1 } },
      ],
    );
  });

  test("refuses more things than colours before it names any of them", (): void => {
    const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask(forest(AutoMovieFilmSemanticMaskColors));
    assert.ok(!result.success);
    const error = result.errors[0];
    assert.ok(error?.kind === "capacity");
    assert.deepEqual([error.required, error.limit], [AutoMovieFilmSemanticMaskColors + 6, AutoMovieFilmSemanticMaskColors]);
  });

  test("serializes the same verified palette after its entries are reordered", (): void => {
    const mask: IAutoMovieSemanticMask = maskOf();
    const sidecar =
      AutoMovieFilmRenderSemanticMask.renderAutoMovieSemanticMaskSidecar({
        ...mask,
        entries: [...mask.entries].reverse(),
      });
    assert.ok(sidecar.success);
    assert.equal(sidecar.value, `${JSON.stringify(mask, null, 2)}\n`);
    const decoded: unknown = JSON.parse(sidecar.value);
    assert.deepEqual(
      AutoMovieFilmRenderSemanticMask.verifyAutoMovieSemanticMask(decoded),
      { success: true, value: mask },
    );
  });

  test("reports unsupported, malformed and tampered masks without emitting a sidecar", (): void => {
    const mask: IAutoMovieSemanticMask = maskOf();
    const [entry, ...remaining] = mask.entries;
    assert.ok(entry);
    const cases: readonly ISemanticMaskVerificationCase[] = [
      { input: null, kind: "invalid", path: "$input" },
      {
        input: { ...mask, version: 1, protocol: "automovie.semantic-mask.v1" },
        kind: "unsupported", path: "$input.version",
      },
      {
        input: { ...mask, protocol: "foreign.semantic-mask.v2" },
        kind: "unsupported", path: "$input.protocol",
      },
      { input: { ...mask, entries: {} }, kind: "invalid", path: "$input.entries" },
      {
        input: { ...mask, entries: [{ ...entry, extra: true }, ...remaining] },
        kind: "invalid", path: "$input.entries[0]",
      },
      {
        input: { ...mask, entries: [{ ...entry, nodes: [false] }, ...remaining] },
        kind: "invalid", path: "$input.entries[0].nodes[0]",
      },
      {
        input: { ...mask, entries: [{ ...entry, kind: 7 }, ...remaining] },
        kind: "invalid", path: "$input.entries[0]",
      },
      {
        // Any kind is admitted, so an altered one is found by the digest.
        input: { ...mask, entries: [{ ...entry, kind: "garment" }, ...remaining] },
        kind: "digest-mismatch", path: "$input.digest",
      },
      {
        input: { ...mask, entries: [{ ...entry, label: "altered label" }, ...remaining] },
        kind: "digest-mismatch", path: "$input.digest",
      },
    ];
    for (const { input, kind, path } of cases) {
      const result =
        AutoMovieFilmRenderSemanticMask.verifyAutoMovieSemanticMask(input);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors.length, 1);
      assert.equal(result.errors[0]!.kind, kind);
      assert.equal(result.errors[0]!.path, path);
      assert.deepEqual(
        AutoMovieFilmRenderSemanticMask.renderAutoMovieSemanticMaskSidecar(
          input,
        ),
        result,
      );
    }
  });
});
