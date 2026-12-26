import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../index";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

const APPEARANCE = {
  skin: { oiliness: 0.4, wrinkles: 0.5, seed: 3 },
  hair: { style: "crop", length: 18, curl: "I", hairline: "round", color: "brown" },
  browPair: { left: { color: "black" }, right: { color: "black" } },
  lashPair: { left: { color: "black", length: 10 }, right: { color: "black", length: 10 } },
  underwear: { top: "bra", bottom: "boxerBriefs", color: "#124155" },
} as const;

test.each(["smallWoman", "largeMan"] as const)("hair attachment selections survive replay without rebuilding the body on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const brow = { factory: "arch", revision: "one", region: "brow", side: "right" } as const;
  const scalp = { factory: "locks", revision: "one", region: "scalp" } as const;
  const lash = { factory: "curve", revision: "one", region: "lash", side: "left" } as const;
  const appearance = { ...APPEARANCE, attachments: [scalp, brow, lash] };
  const prepare = (): never => assert.fail("A parameter or bind read must not prepare hair.");
  const factories = { ears: {}, attachments: {
    arch: { region: "brow", revision: "one", prepare },
    locks: { region: "scalp", revision: "one", prepare },
    curve: { region: "lash", revision: "one", prepare },
  } } as const;
  const entered = AutoMovieHumanParameters.admit({ ...params, appearance }, factories);
  if (!entered.success) assert.fail(JSON.stringify(entered.errors));
  assert.deepEqual(entered.value.parameters.appearance, appearance);
  const replay = AutoMovieHumanParameters.restore(entered.value.identity, factories);
  assert.deepEqual(replay.value, entered.value);
  const bad = AutoMovieHumanParameters.decode(JSON.stringify({
    ...params, appearance: { ...appearance, attachments: [
      scalp, { ...brow, revision: "unknown" }, lash, { ...brow, factory: "constructor" },
      { ...scalp, side: "left" }, lash,
    ] },
  }), "auto", factories);
  assert.ok(!bad.success && bad.value);
  assert.deepEqual(bad.errors.map((issue) => issue.path),
    ["1.revision", "3.factory", "4.side", "5"].map((key) => "$.appearance.attachments." + key));
  assert.deepEqual(bad.value.parameters.appearance, { ...APPEARANCE, attachments: [scalp, lash] });
  const absent = AutoMovieHumanParameters.restore(entered.value.identity);
  assert.ok(!absent.success);
  const compiler = new AutoMovieCompiler({ modelFactories: { human: factories } });
  try {
    const prepareBody = (parameters: typeof params) => compiler.model.product({
      type: "skin", id: "drawing", detail: "draw",
      human: { type: "human", id: "person", parameters },
    }, { type: "skinPreparation" });
    const selected = prepareBody({ ...params, appearance });
    assert.ok(selected.success);
    assert.deepEqual(selected, prepareBody({ ...params, appearance: APPEARANCE }));
  } finally {
    compiler.close();
  }
});

test("a shared appearance read depends only on the chosen attachment revision", () => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const appearance = { ...APPEARANCE, attachments: [
    { region: "lash", side: "right", factory: "curve", revision: "one" },
  ] } as const;
  const body = {
    type: "skin", id: "surface", detail: "coordinates",
    human: { type: "human", id: "actor", parameters: { ...params, appearance } },
  } as const;
  const shared = AutoMovieCompiler.createSharedStore({ version: "hair" });
  let built = 0;
  const runs: string[] = [];
  const ids: string[] = [];
  const preparations: string[] = [];
  const work: [string, string, number, number][] = [];
  try {
    for (const revision of ["one", undefined, "two", "one"]) {
      const attachments: IAutoMovieHumanPartFactories["attachments"] = revision ? {
        curve: {
          revision, region: "lash",
          prepare({ source, side, anatomical }) {
            ++built;
            assert.equal(side, "right");
            return { part: anatomical({ ...source, length: 8 }) };
          },
        },
      } : undefined;
      const compiler = new AutoMovieCompiler({
        shared, modelFactories: { human: { attachments } },
        observe: (event) => {
          if (event.name === "human.appearance" || event.name === "human.boundSkin" || event.name === "human.skinSurface")
            work.push([event.name, event.type, shared.size, shared.bytes]);
          if (event.name === "human.appearance" && (event.type === "execute" || event.type === "reuse"))
            runs.push(event.type);
        },
      });
      try {
        const base = compiler.model.product(body, { type: "skinPreparation" });
        assert.ok(base.success);
        preparations.push(base.value.identity);
        const read = compiler.model.product(body, { type: "appearance", size: 256 });
        if (!read.success) assert.fail(JSON.stringify(read.errors));
        ids.push(read.value.model.id);
        work.push(["product", revision ?? "missing", shared.size, shared.bytes]);
        const choices = read.warnings?.filter((entry) => entry.segments.includes("attachments")) ?? [];
        assert.deepEqual(choices.map((entry) => entry.segments.slice(-2)),
          revision === "one" ? [] : [[0, revision ? "revision" : "factory"]]);
      } finally {
        compiler.close();
      }
    }
    assert.equal(new Set(preparations).size, 1);
    assert.deepEqual(runs, ["execute", "execute", "execute", "reuse"],
      JSON.stringify({ runs, built, ids, capacity: shared.capacity, work }));
    assert.equal(built, 1);
    assert.equal(ids[0], ids[3]);
    assert.notEqual(ids[0], ids[1]);
    assert.notEqual(ids[0], ids[2]);
  } finally {
    shared.close();
  }
});
