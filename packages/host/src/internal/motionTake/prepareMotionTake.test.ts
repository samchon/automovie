import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IPreparedMotionTake } from "./IPreparedMotionTake";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieConstraintError,
  IAutoMovieMotionTake,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { channel, type Channel } from "node:diagnostics_channel";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import { takeSequence } from "../test/takeSequence";
import { takeStaging } from "../test/takeStaging";
import { MOTION_TAKE_COMMAND } from "./MOTION_TAKE_COMMAND";
import { openMotionTake } from "./openMotionTake";
import { prepareMotionTake } from "./prepareMotionTake";
import { resolveMotionTakePath } from "./resolveMotionTakePath";
import { writeMotionTakeArtifact } from "./writeMotionTakeArtifact";

/** The cli package's own esbuild, linked into each temporary production. */
const ESBUILD: string = path.resolve(
  __dirname,
  "../../../node_modules/esbuild",
);

/**
 * A take source: shot A plays two seconds, then the Human shot B. A branch
 * names its original artifact and source and continues B with a suffix.
 */
function takeSource(
  take: string,
  branch?: IAutoMovieHostMotionTakeSource["branch"],
  sequence: IAutoMovieSequence = takeSequence(),
): string {
  const recipe: IAutoMovieHostMotionTakeSource = {
    production: "rain",
    take,
    sequence: "film",
    declarations: [sequence],
    assets: [],
    bindings: [],
    seeds: [{ id: "human:B", value: "7" }],
    ...(branch === undefined ? {} : { branch }),
  };
  return `export default function () { return ${JSON.stringify(recipe)}; }\n`;
}

const ANCHOR = {
  sequence: "film",
  entry: 1,
  shot: "B",
  outputSeconds: 3,
  sourceSeconds: 1,
  side: "after",
};

/** What this process loaded in all cases, each of which has a root of its own. */
const LOADED: AutoMovieHostMotionTake.ILoaded = {
  files: new Map(),
  installs: new Map(),
};

type Input = Omit<AutoMovieHostMotionTake.IOpenInput, "loaded">;

function admit(input: Input): ReturnType<typeof prepareMotionTake> {
  return prepareMotionTake({ ...input, loaded: LOADED });
}

async function prepare(
  input: Input,
): Promise<IPreparedMotionTake> {
  const prepared: IAutoMovieResult<
    IPreparedMotionTake,
    IAutoMovieConstraintError | IAutoMovieCompilerFinding,
    AutoMovieHostMotionTake.IOpenFallback | null
  > = await admit(input);
  assert(prepared.success);
  return prepared.value;
}

async function refuses(
  input: Input,
  reason: string,
): Promise<void> {
  const result: IAutoMovieResult<
    IPreparedMotionTake,
    IAutoMovieConstraintError | IAutoMovieCompilerFinding,
    AutoMovieHostMotionTake.IOpenFallback | null
  > = await admit(input);
  assert.equal(result.success, false);
  assert.equal(result.errors[0]?.reason, reason);
  if (input.create?.mode === "branch" && result.errors[0]?.domain === "compiler")
    assert.equal(result.value?.cut?.production.sequenceId, "film");
  else assert.equal(result.value, null);
}

describe("prepareMotionTake", () => {
  test("reports a retained cut without saving a refused selection", async () => {
    await withProduction(async (root) => {
      const output = vi.spyOn(console, "log").mockImplementation(() => {});
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const code = await MOTION_TAKE_COMMAND.run({
          root, args: ["save", "src/take.mjs", "takes/no.json", "99"],
          executable: "automovie", signal: new AbortController().signal,
        });
        assert.equal(code, 1);
        assert.ok(errors.mock.calls.length > 0);
        assert.deepEqual(await fs.readdir(path.join(root, "takes")), []);
        assert.deepEqual(output.mock.calls.map(([line]) => JSON.parse(line)), [
          { success: false, cut: { sequenceId: "film", duration: 4 } },
        ]);
        output.mockClear();
        errors.mockClear();
        assert.equal(await MOTION_TAKE_COMMAND.run({
          root, args: ["branch", "src/take.mjs", "takes/no.json"],
          executable: "automovie", signal: new AbortController().signal,
        }), 1);
        assert.equal(output.mock.calls.length, 0);
        assert.equal(JSON.parse(errors.mock.calls[0]![0]).path, "$input.create.mode");
        assert.deepEqual(await fs.readdir(path.join(root, "takes")), []);
      } finally {
        output.mockRestore();
        errors.mockRestore();
      }
    });
  });

  test("admits a take at the selected instant, then admits the same take from its published artifact", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const props: Input = {
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
      };
      const saved: IPreparedMotionTake = await prepare({
        ...props,
        create: { mode: "save", outputSeconds: 3 },
      });
      assert.equal(saved.root, root);
      assert.deepEqual(saved.take.anchor, ANCHOR);
      assert.deepEqual(saved.cut.anchor, ANCHOR);
      assert.deepEqual(saved.take.source, {
        module: "src/take.mjs",
        export: "default",
      });
      assert.deepEqual(saved.take.provenance.seeds, [
        { id: "human:B", value: "7" },
      ]);
      assert.equal(saved.take.parent, undefined);
      assert.equal(saved.parent, undefined);
      await publish(root, "takes/take.json", saved.take);

      const reopened: IPreparedMotionTake = await prepare(props);
      assert.deepEqual(reopened.take, saved.take);
    });
  });

  test("an interruption while the source is built saves no take", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const building: Channel = channel("automovie.test.take.building");
      const controller: AbortController = new AbortController();
      const reason: Error = new Error("Interrupted by SIGINT.");
      const cancel = (): void => controller.abort(reason);
      await fs.writeFile(
        path.join(root, "src", "slow.mjs"),
        [
          'import { channel } from "node:diagnostics_channel";',
          takeSource("take-1").replace(
            "{ return",
            '{ channel("automovie.test.take.building").publish(null); return',
          ),
        ].join("\n"),
      );
      building.subscribe(cancel);
      try {
        await assert.rejects(
          openMotionTake({
            root,
            source: "src/slow.mjs",
            artifact: "takes/take.json",
            create: { mode: "save", outputSeconds: 3 },
            loaded: LOADED,
            signal: controller.signal,
          }),
          (error: unknown): boolean => error === reason,
        );
      } finally {
        building.unsubscribe(cancel);
      }
      assert.deepEqual(await fs.readdir(path.join(root, "takes")), []);
    });
  });

  test("opens a saved take whose source changed as the source builds it today, and names the change", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const props: Input = {
        root, source: "src/take.mjs", artifact: "takes/take.json",
      };
      const saved: IPreparedMotionTake = await prepare({
        ...props, create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, "takes/take.json", saved.take);
      await fs.writeFile(path.join(root, "tsconfig.json"), '{"files":[]}');
      const reopened: Awaited<ReturnType<typeof prepareMotionTake>> = await admit(props);
      assert(reopened.success);
      assert.deepEqual(reopened.value.take, saved.take);
      assert.deepEqual(reopened.value.cut.anchor, ANCHOR);
      assert.deepEqual(
        reopened.warnings?.map(({ path: at }): string => at),
        ["$input.source", "$artifact.provenance.files[tsconfig.json].sha256"],
      );
    });
  });

  test("opens a take at the end of an edit that became shorter than its anchor", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const artifact: string = "takes/take.json";
      const saved: IPreparedMotionTake = await prepare({
        root, source: "src/take.mjs", artifact, create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, artifact, saved.take);
      // Shot A alone lasts two seconds. A module of its own avoids the loaded one.
      await fs.writeFile(
        path.join(root, "src", "short.mjs"),
        takeSource("take-1", undefined, takeSequence(["A"])),
      );
      const opened: Awaited<ReturnType<typeof prepareMotionTake>> = await admit({
        root, source: "src/short.mjs", artifact,
      });
      assert(opened.success);
      const { entry, shot, outputSeconds, side } = opened.value.cut.anchor;
      assert.deepEqual([entry, shot, outputSeconds, side], [0, "A", 2, "before"]);
      assert.ok(opened.warnings?.some(({ path: at }): boolean => at === "$artifact.source.module"));
      assert.ok(opened.warnings?.some(({ domain }): boolean => domain === "compiler"));
      assert.deepEqual(opened.warnings?.flatMap((finding) =>
        finding.domain === "compiler" ? [finding.producer] : []), ["film.anchor"]);
    });
  });

  test("a file difference does not explain a changed take name or a changed branch prefix", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const source = "src/take.mjs";
      const artifact = "takes/take.json";
      const saved = await prepare({ root, source, artifact, create: { mode: "save", outputSeconds: 3 } });
      await publish(root, artifact, saved.take);
      const branch = await prepare({
        root, source: "src/branch.mjs", artifact: "takes/branch.json", create: { mode: "branch" },
      });
      await publish(root, "takes/branch.json", branch.take);
      const changed = { ...takeSequence(), rate: { numerator: 25, denominator: 1 } };
      for (const [module, file, recipe, reason] of [
        ["src/renamed.mjs", artifact, takeSource("renamed"), "take-provenance: replay inputs or anchor changed"],
        ["src/new.mjs", "takes/branch.json", takeSource("take-2", { source, artifact }, changed),
          "take-provenance: changed staging or event before the join"],
      ] as const) {
        await fs.writeFile(path.join(root, module), recipe);
        const result = await admit({ root, source: module, artifact: file });
        assert(result.success);
        assert.ok(result.warnings?.some(({ path: at }) => at === "$artifact.source.module"));
        assert.deepEqual(result.warnings?.flatMap((finding) =>
          finding.domain === "compiler" ? [finding.reason] : []), [reason]);
      }
    });
  });

  test("refuses to reopen without a saved artifact or selected time", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(
        admit({
          root,
          source: "src/take.mjs",
          artifact: "takes/take.json",
        }),
      );
    });
  });

  test("opens a branch whose staging names an unknown instant, and tells that error", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const original = await prepare({
        root, source: "src/take.mjs", artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, "takes/take.json", original.take);
      await fs.writeFile(path.join(root, "src", "branch.mjs"), takeSource("take-2", {
        artifact: "takes/take.json", source: "src/take.mjs",
        staging: { ...takeStaging(1), end: { type: "instant", id: "missing" } },
      }));
      const result = await admit({
        root, source: "src/branch.mjs", artifact: "takes/branch.json",
        create: { mode: "branch" },
      });
      assert(result.success);
      assert.equal(result.value.cut.production.sequenceId, "film");
      assert.equal(result.value.take.parent?.path, "takes/take.json");
      assert.ok(result.warnings?.some(({ severity }): boolean => severity === "error"));
    });
  });

  test("branches a saved original at its anchor and records the original as parent", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const original: IPreparedMotionTake = await prepare({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, "takes/take.json", original.take);
      const text: string = await fs.readFile(
        path.join(root, "takes", "take.json"),
        "utf8",
      );
      const branched: IPreparedMotionTake = await prepare({
        root,
        source: "src/branch.mjs",
        artifact: "takes/branch.json",
        create: { mode: "branch" },
      });
      assert.deepEqual(branched.take.anchor, ANCHOR);
      assert.deepEqual(branched.take.parent, {
        path: "takes/take.json",
        sha256: createHash("sha256").update(text).digest("hex"),
      });
      assert.equal(branched.parent?.take, "take-1");
      assert.deepEqual(branched.parentCut?.anchor, ANCHOR);
      await publish(root, "takes/branch.json", branched.take);

      const reopened: IPreparedMotionTake = await prepare({
        root,
        source: "src/branch.mjs",
        artifact: "takes/branch.json",
      });
      assert.deepEqual(reopened.take, branched.take);
      // A branch is never the original of another branch.
      await fs.writeFile(
        path.join(root, "src", "twig.mjs"),
        takeSource("take-3", {
          artifact: "takes/branch.json",
          source: "src/branch.mjs",
        }),
      );
      await refuses(
        {
          root,
          source: "src/twig.mjs",
          artifact: "takes/twig.json",
          create: { mode: "branch" },
        },
        "take-provenance: branch the saved original take",
      );
    });
  });

  test("refuses to branch a source without an original, and saves a branch source as the branch it is", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await refuses(
        { root, source: "src/take.mjs", artifact: "takes/take.json", create: { mode: "branch" } },
        "take-provenance: the selected source module names no original to branch",
      );
      const original: IPreparedMotionTake = await prepare({
        root, source: "src/take.mjs", artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, "takes/take.json", original.take);
      // The asked second is not the anchor of the original, which a branch keeps.
      const saved: Awaited<ReturnType<typeof prepareMotionTake>> = await admit({
        root, source: "src/branch.mjs", artifact: "takes/branch.json",
        create: { mode: "save", outputSeconds: 1 },
      });
      assert(saved.success);
      assert.equal(saved.value.take.parent?.path, "takes/take.json");
      assert.deepEqual(saved.value.take.anchor, ANCHOR);
      assert.deepEqual(saved.warnings?.map(({ path: at }): string => at), ["$input.create.mode"]);
    });
  });

  test("checks staging, event ownership and the entire branch prefix against the saved bytes", async (): Promise<void> => {
    await withProduction(async (root: string): Promise<void> => {
      const source: string = "src/take.mjs";
      const artifact: string = "takes/take.json";
      const original: IPreparedMotionTake = await prepare({
        root, source, artifact, create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, artifact, original.take);
      const sequence: IAutoMovieSequence = takeSequence();
      const [a, b] = sequence.entries;
      assert(a?.type === "play" && b?.type === "play");
      assert(a.shot.type === "shot" && b.shot.type === "shot");
      const shot: IAutoMovieShot = b.shot;
      assert(shot.scene.type === "scene" && shot.placement.type === "fixed");
      const changed = (entry: Partial<IAutoMovieSequenceShot>): IAutoMovieSequence =>
        ({ ...sequence, entries: [a, { ...b, ...entry }] });
      const event = (seconds: number): IAutoMovieSequence => changed({
        shot: {
          ...shot,
          events: [{
            id: "arrive", kind: "arrival", subjects: ["ball"],
            at: { type: "second", seconds },
          }],
        },
      });
      const invalid: IAutoMovieSequence[] = [
        { ...sequence, rate: { numerator: 25, denominator: 1 } },
        { ...sequence, entries: [{ ...a, playbackRate: 2 }, b] },
        { ...sequence, entries: [{ ...a, shot: { ...a.shot, name: "Renamed" } }, b] },
        { ...sequence, entries: [{ ...a, shot }, b] },
        changed({ trim: { type: "seconds", start: 0.25, duration: 1.75 } }),
        changed({ shot: { ...shot, scene: { ...shot.scene, id: "hall" } } }),
        changed({ shot: { ...shot, lens: { ...shot.lens, focalLength: 35 } } }),
        {
          ...sequence,
          entries: [
            { ...a, transition: { kind: "fade", inOffset: 0.25, outOffset: 0 } },
            { ...b, trim: { type: "seconds", start: 0.25, duration: 1.75 } },
          ],
        },
        event(0.5),
      ];
      const edits: IAutoMovieSequence[] = [...invalid, takeSequence(["A", "B", "C"]), event(1.5)];
      for (const [index, edit] of edits.entries()) {
        const module: string = "src/branch-" + index + ".mjs";
        await fs.writeFile(path.join(root, module), takeSource("take-" + (index + 2), { source, artifact }, edit));
        const result: Awaited<ReturnType<typeof prepareMotionTake>> = await admit({
          root, source: module, artifact: "takes/new.json", create: { mode: "branch" },
        });
        if (index < invalid.length) {
          assert(!result.success);
          assert.equal(result.errors[0]?.domain, "compiler");
        } else {
          assert(result.success);
          assert.deepEqual(result.value.take.anchor, ANCHOR);
          assert.equal(result.value.take.parent?.path, artifact);
        }
      }
    });
  });

  test("refuses a branch that keeps the original take's name", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const original: IPreparedMotionTake = await prepare({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      await publish(root, "takes/take.json", original.take);
      await fs.writeFile(
        path.join(root, "src", "same.mjs"),
        takeSource("take-1", {
          artifact: "takes/take.json",
          source: "src/take.mjs",
        }),
      );
      await refuses(
        {
          root,
          source: "src/same.mjs",
          artifact: "takes/same.json",
          create: { mode: "branch" },
        },
        "take-provenance: branch requires a distinct take in the original production",
      );
    });
  });
});

/** Publish an admitted take where the production's artifact reference names. */
async function publish(
  root: string,
  artifact: string,
  take: IAutoMovieMotionTake,
): Promise<void> {
  await writeMotionTakeArtifact(
    await resolveMotionTakePath(root, artifact, "create"),
    take,
  );
}

/** Run a case in a temporary production with only the bundler installed. */
async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-prepare-")),
  );
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(path.join(root, "tsconfig.json"), "{}");
    await fs.mkdir(path.join(root, "src"));
    await fs.mkdir(path.join(root, "takes"));
    await fs.writeFile(
      path.join(root, "src", "take.mjs"),
      takeSource("take-1"),
    );
    await fs.writeFile(
      path.join(root, "src", "branch.mjs"),
      takeSource("take-2", {
        artifact: "takes/take.json",
        source: "src/take.mjs",
      }),
    );
    await fs.mkdir(path.join(root, "node_modules"));
    await fs.symlink(
      await fs.realpath(ESBUILD),
      path.join(root, "node_modules", "esbuild"),
      "junction",
    );
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
