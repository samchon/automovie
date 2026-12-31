import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBundleStore } from "./IBundleStore";
import { createBundleStore } from "./createBundleStore";

describe("createBundleStore", (): void => {
  /** A build that ends when it is told, and the number of builds that began. */
  function bench(): {
    readonly store: IBundleStore<string>;
    readonly begun: string[];
    readonly build: (script: string) => () => Promise<string>;
    readonly held: (script: string) => { readonly run: () => Promise<string>; readonly end: () => void };
  } {
    const begun: string[] = [];
    return {
      store: createBundleStore(),
      begun,
      build: (script) => async (): Promise<string> => {
        begun.push(script);
        return script;
      },
      held: (script) => {
        let end: () => void = () => undefined;
        const ended: Promise<void> = new Promise((resolve) => { end = resolve; });
        return {
          run: async (): Promise<string> => {
            begun.push(script);
            await ended;
            return script;
          },
          end: () => end(),
        };
      },
    };
  }

  test("a revision bundles each key once, and another revision or a replacement bundles it anew", async (): Promise<void> => {
    const { store, begun, build } = bench();
    const requests: readonly [sdk: string, replace: boolean, key: string, script: string, expected: string][] = [
      ["one", false, "skin", "a", "a"], ["one", false, "skin", "b", "a"], ["one", false, "cloth", "c", "c"],
      ["one", true, "skin", "d", "d"], ["one", false, "skin", "e", "d"], ["two", false, "skin", "f", "f"],
      ["two", false, "skin", "g", "f"],
    ];
    for (const [sdk, replace, key, script, expected] of requests)
      assert.equal(await store.open(sdk, replace)(key, build(script)), expected, script);
    assert.deepEqual(begun, ["a", "c", "d", "f"]);
  });

  test("requests that ask during a build wait for that build", async (): Promise<void> => {
    const { store, begun, build, held } = bench();
    const slow = held("one build");
    const first: Promise<string> = store.open("one", false)("skin", slow.run);
    const second: Promise<string> = store.open("one", false)("skin", build("another"));
    slow.end();
    assert.deepEqual(await Promise.all([first, second]), ["one build", "one build"]);
    assert.deepEqual(begun, ["one build"]);
  });

  test("a build that runs during a replacement answers its own request alone", async (): Promise<void> => {
    const { store, begun, build, held } = bench();
    const old = held("old");
    const first: Promise<string> = store.open("one", false)("skin", old.run);
    const replacement = store.open("one", true);
    old.end();
    assert.equal(await first, "old");
    assert.equal(await replacement("skin", build("new")), "new");
    assert.equal(await store.open("one", false)("skin", build("later")), "new");
    assert.deepEqual(begun, ["old", "new"]);
  });

  test("a build of an earlier revision that ends late never answers the present one", async (): Promise<void> => {
    const { store, begun, build, held } = bench();
    const old = held("old");
    const first: Promise<string> = store.open("one", false)("skin", old.run);
    assert.equal(await store.open("two", false)("skin", build("present")), "present");
    old.end();
    assert.equal(await first, "old");
    assert.equal(await store.open("two", false)("skin", build("again")), "present");
    assert.deepEqual(begun, ["old", "present"]);
  });

  test("a build that fails leaves nothing for the next request", async (): Promise<void> => {
    const { store, build } = bench();
    await assert.rejects(store.open("one", false)("skin", async () => { throw new Error("broken entry"); }), /broken entry/u);
    assert.equal(await store.open("one", false)("skin", build("whole")), "whole");
  });

  test("a warm bundle whose verified identity changed is built again without poisoning later hits", async (): Promise<void> => {
    const { store, begun, build } = bench();
    let valid: boolean = true;
    const open = store.open("one", false);
    assert.equal(await open("skin", build("a"), () => valid), "a");
    assert.equal(await open("skin", build("b"), () => valid), "a");
    valid = false;
    assert.equal(await open("skin", build("c"), () => valid), "c");
    valid = true;
    assert.equal(await open("skin", build("d"), () => valid), "c");
    assert.deepEqual(begun, ["a", "c"]);
  });

  test("requests that ask while a verified rebuild runs share that one build", async (): Promise<void> => {
    const { store, begun, build, held } = bench();
    let valid: boolean = true;
    const open = store.open("one", false);
    assert.equal(await open("skin", build("a"), () => valid), "a");
    valid = false;
    const verify = (bundle: string): boolean => bundle === "rebuilt" || valid;
    const slow = held("rebuilt");
    const first: Promise<string> = open("skin", slow.run, verify);
    const second: Promise<string> = open("skin", build("another"), verify);
    slow.end();
    assert.deepEqual(await Promise.all([first, second]), ["rebuilt", "rebuilt"]);
    assert.deepEqual(begun, ["a", "rebuilt"]);
  });
});
