import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieRenderContent,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSemanticMaskError,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { sceneFixture } from "../internal/test/engine/sceneFixture";
import {
  AutoMovieFilmRenderNode,
  AutoMovieFilmRenderSemanticMask,
  AutoMovieFilmSemanticMaskColors,
  AutoMovieFilmSemanticMaskSpaceNode,
} from "../index";

interface ISemanticMaskVerificationCase {
  input: unknown;
  kind: IAutoMovieSemanticMaskError["kind"];
  path: string;
}

/** The five-node tower scene. */
function subject(): IAutoMovieRenderContent {
  return {
    scene: sceneFixture(),
  };
}

function maskOf(input: IAutoMovieRenderContent = subject()): IAutoMovieSemanticMask {
  const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask(input);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("AutoMovieFilmRenderSemanticMask", (): void => {
  test("population slots and explicit drawables share one semantic identity space", (): void => {
    const populations = [
      { id: "α", count: 3, heroes: [{ slot: 1, actor: "a" }] },
      { id: "β", count: 1, heroes: [] },
    ] as unknown as readonly IAutoMovieCompiledPopulation[];
    const drawable = (id: string) => ({ id, kind: "custom", label: null, owner: null, nodes: ["ink"] });
    const valid = [drawable("population-slot:α#1"), drawable("other")];
    const forward = maskOf({ ...subject(), populations, drawables: valid });
    const reverse = maskOf({ ...subject(), populations: [...populations].reverse(), drawables: [...valid].reverse() });
    assert.deepEqual(forward, reverse);
    assert.equal(new Set(forward.entries.map(({ id }) => id)).size, forward.entries.length);
    for (const id of ["population-slot:α#0", "population-slot:β#0"]) {
      const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask({
        ...subject(), populations, drawables: [...valid, drawable(id)],
      });
      assert.ok(!result.success, id);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map((error) => [
        error.kind, error.path, error.kind === "duplicate-identity" ? error.semanticId : null,
      ]), [["duplicate-identity", "$input", id]]);
    }
  });

  /**
   * `deriveSemanticMask` gives every drawable of a render subject its own colour
   * under its own id, so a pixel can be read back as the thing it shows.
   *
   * Scenarios, on the tower scene of five nodes:
   *
   * 1. The mask is of protocol `automovie.semantic-mask.v3` on a black background.
   * 2. The mask has five entries in ascending id order and five distinct colours.
   * 3. The same subject gives the same digest; a scene of six nodes gives a mask of
   *    six entries and another digest.
   * 4. Two nodes of one id are two claimants of one semantic id and are refused.
   */
  test("deriveSemanticMask gives every drawable of a render subject its own colour under its own id, so a pixel can be read back as the thing it shows", (): void => {
    const mask: IAutoMovieSemanticMask = maskOf();
    assert.deepEqual([mask.protocol, mask.background], ["automovie.semantic-mask.v3", "#000000"], "protocol and background");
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
      });
    assert.ok(maskOf()
        .digest === mask.digest &&
        grown.entries.length === 6 &&
        grown.digest !== mask.digest, "a stable digest and a larger mask");
    const duplicate = sceneFixture().nodes[0]!;
    const result = AutoMovieFilmRenderSemanticMask.deriveAutoMovieSemanticMask({
      scene: { ...sceneFixture(), nodes: [duplicate, duplicate] },
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    const error = result.errors[0];
    assert.ok(error?.kind === "duplicate-identity");
    assert.equal(error.semanticId, `node:${duplicate.id}`);
  });

  test("a population has a colour of its own beside the nodes of the scene, and so has each member but its heroes", (): void => {
    const populations = [
      { id: "guard", count: 3, heroes: [{ slot: 1, actor: "captain" }] }, { id: "crowd", count: 0, heroes: [] },
    ] as unknown as IAutoMovieRenderContent["populations"];
    const entries = maskOf({ ...subject(), populations }).entries;
    assert.deepEqual(entries.filter(({ kind }) => kind === "population").map(({ nodes }) => nodes), [["population:crowd"], ["population:guard"]]);
    assert.deepEqual(entries.filter(({ kind }) => kind === "population-slot").map(({ id, owner, nodes, slot }) => ({ id, owner, nodes, slot })), [
      { id: "population-slot:guard#0", owner: "population:guard", nodes: [], slot: { population: "guard", index: 0 } },
      { id: "population-slot:guard#2", owner: "population:guard", nodes: [], slot: { population: "guard", index: 2 } },
    ]);
    assert.equal(new Set(entries.map(({ color }) => JSON.stringify(color))).size, 9);
  });

  test("a flame, a picture on a face and the particles of an effect have colours of their own", (): void => {
    const drawables = [
      AutoMovieFilmRenderNode.flame({ id: "wick", node: "candle" }),
      AutoMovieFilmRenderNode.surfaceGraphic({ node: "kiosk", surface: "screen" }),
      AutoMovieFilmRenderNode.effect({ id: "ash", zone: "crater", kind: "volcanic ash" }),
    ];
    const entries = maskOf({ ...subject(), drawables }).entries.filter(({ kind }) => kind !== "node");
    assert.deepEqual(entries.map(({ id, label, owner, nodes }) => [id, label, owner, nodes]), [
      ["effect:ash", "volcanic ash", null, ["effect:crater:ash"]],
      ["flame:candle/wick", null, "node:candle", ["flame:candle/wick"]],
      ["surface-graphic:kiosk/screen", null, "node:kiosk", ["surface-graphic:kiosk/screen"]],
    ]);
  });

  test("a drawable of any kind has a colour of its own under its own id", (): void => {
    const drawables: IAutoMovieRenderContent["drawables"] = [{ id: "smoke:chimney", kind: "smoke", label: "grey",
      owner: "node:house", nodes: ["smoke:chimney"] }];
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

  function forest(count: number): IAutoMovieRenderContent {
    // The mask reads the identity, the size and the heroes of a population, and nothing of its layout.
    return { ...subject(), populations: [{ id: "forest", count, heroes: [] } as unknown as IAutoMovieCompiledPopulation] };
  }

  test("gives each tree of a large forest its own colour and keeps the other colours", (): void => {
    // Of 20,000 hashed colours among 2^24 about n² / 2N = 12 fall on one that is taken.
    const mask: IAutoMovieSemanticMask = maskOf(forest(20_000));
    // Five nodes, the population and its trees.
    assert.equal(mask.entries.length, 20_006);
    const colors: Set<string> = new Set(mask.entries.map((entry): string => entry.color));
    assert.equal(colors.size, 20_006);
    assert.ok(!colors.has("#000000"));
    assert.deepEqual(mask.unaddressed, []);
    const nodes: Map<string, string> = new Map(maskOf().entries.map((entry): [string, string] => [entry.id, entry.color]));
    for (const { id, color } of maskOf(forest(1)).entries) assert.equal(nodes.get(id) ?? color, color);
  });

  test("addresses a population by the group it is drawn under and a member by its slot", (): void => {
    const entries: IAutoMovieSemanticMaskEntry[] = maskOf(forest(2)).entries.filter(({ id }): boolean => id.startsWith("population"));
    assert.deepEqual(
      entries.map(({ id, owner, nodes, slot }) => ({ id, owner, nodes, slot })),
      [
        { id: "population-slot:forest#0", owner: "population:forest", nodes: [], slot: { population: "forest", index: 0 } },
        { id: "population-slot:forest#1", owner: "population:forest", nodes: [], slot: { population: "forest", index: 1 } },
        { id: "population:forest", owner: null, nodes: ["population:forest"], slot: null },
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
        input: { ...mask, protocol: "foreign.semantic-mask.v3" },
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

  test("autoMovieSemanticMaskNodeIndex, canonicalAutoMovieSemanticMaskPayload, resolveAutoMovieSemanticMask and space node constant work across unrelated scenes", (): void => {
    assert.equal(AutoMovieFilmSemanticMaskSpaceNode, "__automovie_space");
    const firstMask = maskOf();
    const secondMask = maskOf({
      scene: sceneFixture({ extra: true }),
      drawables: [
        {
          id: "space:ground",
          kind: "space",
          label: null,
          owner: null,
          nodes: [AutoMovieFilmSemanticMaskSpaceNode],
        },
        AutoMovieFilmRenderNode.flame({ id: "burner", node: "stove" }),
      ],
    });

    // Node index maps every node id to its entry across both scenes.
    const indexA = AutoMovieFilmRenderSemanticMask.autoMovieSemanticMaskNodeIndex(firstMask);
    const indexB = AutoMovieFilmRenderSemanticMask.autoMovieSemanticMaskNodeIndex(secondMask);
    assert.equal(indexA.size, 5);
    assert.equal(indexB.get(AutoMovieFilmSemanticMaskSpaceNode)?.id, "space:ground");
    assert.equal(indexB.get("flame:stove/burner")?.kind, "flame");

    // Resolve every entry colour, background (null), and unknown colour (null).
    for (const entry of secondMask.entries) {
      const resolved = AutoMovieFilmRenderSemanticMask.resolveAutoMovieSemanticMask(
        secondMask,
        entry.color,
      );
      assert.equal(resolved?.entry.id, entry.id);
    }
    assert.equal(
      AutoMovieFilmRenderSemanticMask.resolveAutoMovieSemanticMask(secondMask, secondMask.background),
      null,
    );
    assert.equal(
      AutoMovieFilmRenderSemanticMask.resolveAutoMovieSemanticMask(secondMask, "#123456") === null ||
        secondMask.entries.some((e) => e.color === "#123456"),
      true,
    );
    assert.equal(
      AutoMovieFilmRenderSemanticMask.resolveAutoMovieSemanticMask(secondMask, "not-a-color"),
      null,
    );

    // Canonical payload orders entries, each entry's nodes, and unaddressed lists regardless of permutation.
    const { digest: _d, ...payload } = secondMask;
    const permuted: Omit<IAutoMovieSemanticMask, "digest"> = {
      ...payload,
      entries: [...payload.entries].reverse().map((entry) => ({
        ...entry,
        nodes: [...entry.nodes, "z-node", "a-node"].reverse(),
      })),
      unaddressed: [
        { population: "p2", slots: 5, reason: "limit", remedy: "reduce" },
        { population: "p1", slots: 2, reason: "limit", remedy: "reduce" },
      ],
    };
    const canonical = AutoMovieFilmRenderSemanticMask.canonicalAutoMovieSemanticMaskPayload(permuted);
    assert.deepEqual(
      canonical.entries.map((e) => e.id),
      [...canonical.entries.map((e) => e.id)].sort(),
    );
    assert.equal(canonical.entries[0]!.nodes[0], "a-node");
    assert.deepEqual(canonical.unaddressed.map((g) => g.population), ["p1", "p2"]);
  });
});
