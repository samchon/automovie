import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSplitDigests } from "./prepareSplitDigests";

/** One emitted file: its text, in which `<name>` imports a file, and what else it imports. */
type IFiles = Readonly<Record<string, string>>;

describe("prepareSplitDigests", (): void => {
  /** Digest the entries of a build, and count how often a text was read. */
  function digest(files: IFiles, entries: readonly string[]): {
    digests: (string | null)[];
    reads: number;
  } {
    let reads: number = 0;
    class Texts extends Map<string, string> {
      public override get(name: string): string | undefined {
        ++reads;
        return super.get(name);
      }
    }
    const texts: Texts = new Texts();
    const outputs: Record<string, { imports: { path: string; kind: "import-statement"; external?: true }[] }> = {};
    for (const [name, text] of Object.entries(files)) {
      texts.set(name, text.replace(/<([^>]+)>/gu, 'import "./$1";'));
      outputs[name] = {
        imports: [
          ...Array.from(text.matchAll(/<([^>]+)>/gu), ([, path]) => ({ path: path!, kind: "import-statement" as const })),
          ...Array.from(text.matchAll(/import "([^."][^"]*)"/gu), ([, path]) => ({
            path: path!, kind: "import-statement" as const, external: true as const,
          })),
        ],
      };
    }
    const digestOf: (entry: string) => string | null = prepareSplitDigests(outputs, texts);
    return { digests: entries.map(digestOf), reads };
  }

  test("Evaluate shared component digests and build configuration ownership", () => {
    for (const n of [8, 16]) {
      const entries = Array.from({ length: n }, (_, i) => "entry" + i);
      const texts = Object.fromEntries(entries.map((entry) => [entry, "<a> " + entry]));
      const files = { ...texts, a: "<b>", b: "<a>" };
      assert.deepEqual(digest(files, []), { reads: 0, digests: [] });
      assert.equal(digest(files, [entries[0]!]).reads, 3);
      const first = digest(files, entries);
      assert.equal(first.reads, n + 2);
      const separate = entries.map((entry) => digest(files, [entry]));
      assert.ok(separate.reduce((sum, entry) => sum + entry.reads, 0) > n + 2);
      assert.deepEqual(first.digests, separate.map((entry) => entry.digests[0]));
      assert.deepEqual(digest(files, [...entries, ...entries]), {
        reads: n + 2, digests: [...first.digests, ...first.digests],
      });
      const changed = digest({ ...files, b: "<a> edit" }, entries);
      for (const [index, value] of first.digests.entries()) assert.notEqual(value, changed.digests[index]);
      assert.deepEqual(digest({ ...files, b: "<missing>" }, entries).digests, entries.map(() => null));
      assert.deepEqual(digest(files, entries), first);
    }
  });

  const FILES: IFiles = {
    "cut.js": "<a.js> <b.js> cut();",
    "sew.js": "<b.js> sew();",
    "fold.js": 'import "three" fold();',
    "a.js": "<b.js> a();",
    "b.js": "<c.js> b();",
    "c.js": "c();",
  };
  const ENTRIES: readonly string[] = ["cut.js", "sew.js", "fold.js"];

  test("reads each part once, however many entries reach it", (): void => {
    const { digests, reads } = digest(FILES, ENTRIES);
    assert.equal(new Set(digests).size, 3);
    assert.equal(reads, Object.keys(FILES).length);
  });

  test("a change reaches the entries that hold it, and the name of a part none", (): void => {
    const { digests }: ReturnType<typeof digest> = digest(FILES, ENTRIES);
    const renamed: IFiles = Object.fromEntries(
      Object.entries(FILES).map(([name, text]): [string, string] => [
        name.replace(/^b\.js$/u, "z.js"), text.replaceAll("<b.js>", "<z.js>"),
      ]),
    );
    assert.deepEqual(digest(renamed, ENTRIES).digests, digests);
    const changesOf = (changed: IFiles): boolean[] =>
      digest({ ...FILES, ...changed }, ENTRIES).digests.map((one, place): boolean => one !== digests[place]);
    assert.deepEqual(changesOf({ "a.js": "<b.js> a(2);" }), [true, false, false]);
    assert.deepEqual(changesOf({ "c.js": "c(2);" }), [true, true, false]);
    assert.deepEqual(changesOf({ "fold.js": 'import "four" fold();' }), [false, false, true]);
    // The same parts, imported in another way.
    assert.deepEqual(changesOf({ "a.js": "<c.js> a();" }), [true, false, false]);
  });

  test("an entry that reaches a missing part has no digest", (): void => {
    const { "a.js": _, ...rest } = FILES;
    assert.deepEqual(
      digest(rest, ENTRIES).digests.map((one): boolean => one === null),
      [true, false, false],
    );
  });
});
