import type {
  IAutoMovieCaptureSubject,
  IAutoMovieCompilerFilm,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { IRenderInputs } from "./IRenderInputs";
import { renderSpanKeys } from "./renderSpanKeys";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return { ...actual, realpath: vi.fn(actual.realpath) };
});

describe("renderSpanKeys", () => {
  test("changes only the spans that name a changed projected asset, and every span for a shared input", async () => {
    await withAssets(async (root) => {
      vi.mocked(fs.realpath).mockClear();
      const first = await keys(root, inputs());
      // The root and each listed projected asset once, however many times a
      // span names it. A projected name that the files do not list costs nothing.
      assert.equal(vi.mocked(fs.realpath).mock.calls.length, 3);
      assert.ok(first !== undefined);
      const near = await keys(root, inputs({ "media/a.bin": digest("c") }));
      assert.ok(near !== undefined);
      assert.notEqual(near[0], first[0]);
      assert.equal(near[1], first[1]);
      const shared = await keys(root, inputs({ "src/film.ts": digest("c") }));
      assert.ok(shared !== undefined);
      assert.notEqual(shared[0], first[0]);
      assert.notEqual(shared[1], first[1]);
    });
  });

  test("keeps a projected asset that it cannot verify in the shared inputs", async () => {
    await withAssets(async (root) => {
      const gone = (value: string): IRenderInputs => {
        const listed = inputs({ "media/gone.bin": value });
        return {
          ...listed,
          projectedAssets: new Set([
            ...listed.projectedAssets!,
            "media/gone.bin",
          ]),
        };
      };
      const first = await keys(root, gone(digest("1")));
      const second = await keys(root, gone(digest("2")));
      assert.ok(first !== undefined && second !== undefined);
      assert.notEqual(second[0], first[0]);
      assert.notEqual(second[1], first[1]);
    });
  });

  test("gives no key to a span whose assets are not all accounted for", async () => {
    await withAssets(async (root) => {
      for (const span of [
        { complete: false, identity: null, files: [] },
        { files: ["media/unlisted.bin"] },
        { files: ["media/b.bin", "media/a.bin"] },
        { files: ["../media/a.bin"] },
      ]) {
        const found = await keys(root, inputs(), [{}, span]);
        assert.ok(found !== undefined);
        assert.match(found[0]!, /^[a-f0-9]{64}$/u);
        assert.equal(found[1], null);
      }
      const refused = { complete: false, identity: null, files: [] };
      assert.equal(await keys(root, inputs(), [refused, refused]), undefined);
      assert.equal(
        await keys(root, { ...inputs(), environment: null }),
        undefined,
      );
    });
  });
});

/** Keys of a two-span film of four frames, with each span changed as asked. */
function keys(
  root: string,
  read: IRenderInputs,
  changes: readonly Partial<IAutoMovieCompilerFilm.IFrameDependency>[] = [
    {},
    {},
  ],
): Promise<readonly (string | null)[] | undefined> {
  const spans: IAutoMovieCompilerFilm.IFrameDependency[] = [
    {
      startFrame: 0,
      endFrame: 2,
      complete: true,
      identity: `sha256:${digest("a")}`,
      files: ["media/a.bin"],
      ...changes[0],
    },
    {
      startFrame: 2,
      endFrame: 4,
      complete: true,
      identity: `sha256:${digest("b")}`,
      files: ["media/b.bin"],
      ...changes[1],
    },
  ];
  const subject: IAutoMovieCaptureSubject = {
    name: "test",
    durationSeconds: 2,
    fps: 2,
    width: 2,
    height: 2,
    views: [],
    marks: [],
    drawables: [],
    schedule: {
      rate: { numerator: 2, denominator: 1 },
      deliveredCut: [],
      transitionSpans: [],
      editorialMarkers: [],
      terminal: 2,
      frames: [0, 1, 2, 3].map((index) => ({
        index,
        productionSecond: index / 2,
        live: null,
        shown: null,
        transition: null,
        entries: ["gap"] as [string],
        sources: [],
      })),
      frameDependencies: spans,
    },
  };
  return renderSpanKeys(root, read, ["request"], "fixture", subject);
}

/** Two projected assets and one source that every span reads. */
function inputs(changed: Record<string, string> = {}): IRenderInputs {
  return {
    identity: digest("0"),
    environment: digest("e"),
    files: new Map(
      Object.entries({
        "media/a.bin": digest("a"),
        "media/b.bin": digest("b"),
        "src/film.ts": digest("f"),
        ...changed,
      }),
    ),
    projectedAssets: new Set([
      "media/a.bin",
      "media/b.bin",
      "media/absent.bin",
    ]),
  };
}

function digest(digit: string): string {
  return digit.repeat(64);
}

async function withAssets(run: (root: string) => Promise<void>): Promise<void> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-spans-"));
  try {
    await fs.mkdir(path.join(root, "media"));
    for (const name of ["a.bin", "b.bin"])
      await fs.writeFile(path.join(root, "media", name), name);
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
