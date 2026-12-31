import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { AutoMovieRenderCapturePlanKeys } from "../../../../render";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";
import type { IProductionHost } from "../command/IProductionHost";
import { instructionNavigation } from "../test/scaffold/instructionNavigation";
import { withGuideExports } from "../test/scaffold/withGuideExports";
import type { IInstructionInstallation } from "./IInstructionInstallation";
import { INSTRUCTION_RECORD } from "./INSTRUCTION_RECORD";
import { installInstructions } from "./installInstructions";

const NOTHING: IInstructionInstallation = {
  written: [],
  changed: [],
  retired: [],
  removed: [],
};

const PAGE: string = ".agents/skills/motion/SKILL.md";
const DROPPED: string = ".agents/skills/dropped/SKILL.md";

/** The text under one Markdown heading up to the next heading of the same or higher level. */
function markdownSection(markdown: string, heading: string): string {
  const start = markdown.indexOf(heading + "\n");
  assert.ok(start >= 0, heading);
  const level = heading.match(/^#+/u)![0]!.length;
  const rest = markdown.slice(start + heading.length + 1);
  const next = rest.search(new RegExp(`^#{1,${level}} `, "mu"));
  return next < 0 ? rest : rest.slice(0, next);
}

/** The instructions of an earlier version and of the one that follows it. */
const EARLIER: Readonly<Record<string, string>> = {
  "AGENTS.md": "# Rules\n\nFirst.\n",
  [PAGE]: "# Motion\n\nFirst.\n",
  [DROPPED]: "# Dropped\n",
};
const LATER: Readonly<Record<string, string>> = {
  "AGENTS.md": "# Rules\n\nSecond.\n",
  [PAGE]: "# Motion\n\nSecond.\n",
};

describe("installInstructions", () => {
  test("Distinguish source packages and converted subsets in installed asset guidance", () => {
    const pages = installedPages(AutoMovieCliScaffold.create({
      kind: "production", name: "assets", title: "Assets",
    }));
    const sources = pages[".agents/skills/3d-modeling/sources.md"]!;
    const conversion = pages[".agents/skills/3d-modeling/conditioning.md"]!;
    assert.match(sources, /installed model/iu);
    assert.match(sources, /subset/iu);
    assert.match(sources, /missing GLB/iu);
    const simready = markdownSection(sources, "### SimReady");
    assert.match(simready, /\[SimReady subset\]\(https:\/\/huggingface\.co\/datasets\/codepawl\/simready-glb\)/u);
    assert.match(simready, /\[SimReady Central\]\(https:\/\/huggingface\.co\/spaces\/nvidia\/simready-central\)/u);
    assert.match(simready, /`com\.nvidia\.simready\.packaging\.json`/u);
    assert.match(simready, /`engine\/<asset>\/<asset>\.glb`/u);
    assert.match(simready, /`Download with hf`/u);
    assert.match(simready, /`\.metadata\/com\.nvidia\.simready\.packaging\.bom\.json`/u);
    const openusd = markdownSection(conversion, "### OpenUSD");
    for (const item of ["references", "payloads", "textures", "metersPerUnit", "upAxis", "transforms"])
      assert.match(openusd, new RegExp(`\\b${item}\\b`, "u"), item);
  });

  test("Validate every reachable installed guide and public command", async () => {
    const files = AutoMovieCliScaffold.create({
      kind: "production", name: "guides", title: "Guides",
    });
    const pages = installedPages(files);
    const commands = await hostOptions();
    const { scripts }: { scripts: Record<string, string> } = JSON.parse(files["package.json"]!);
    withGuideExports(files, pages, (hasExport) => {
      assert.ok(hasExport("IAutoMovieSequenceShot.continuity", "@automovie/interface"));
      assert.ok(hasExport("IAutoMovieSequenceShot.IContinuity", "@automovie/interface"));
      assert.equal(hasExport("IAutoMovieSequenceShot.missing", "@automovie/interface"), false);
      const check = (code: string, sourceLine: string): string[] => {
        const errors = commandErrors(code, sourceLine, scripts, commands);
        const from = /(?:from|in) `(@automovie\/[a-z-]+)`/u.exec(sourceLine)?.[1];
        for (const [name] of code.matchAll(/\bI?AutoMovie\w+(?:\.\w+)*/gu))
          if (!hasExport(name, from))
            errors.push(`${name} (missing public export${from ? " from " + from : ""})`);
        return errors;
      };
      assert.deepEqual(instructionNavigation(pages, check), []);
      for (const [page, original, broken] of [
        ["AGENTS.md", "#intake", "#missing-heading"],
        ["AGENTS.md", "production/director.md", "production/missing.md"],
        [".agents/skills/3d-modeling/archetypes.md", "AutoMovieArchetypeMeasure.sum", "AutoMovieArchetypeMeasure.missing"],
        [".agents/skills/production/assembly.md", "IAutoMovieSequenceShot.continuity", "IAutoMovieSequenceShot.missing"],
        [".agents/skills/3d-modeling/conditioning.md", "AutoMovieIngestGltf.inspect", "AutoMovieIngestGltf.missing"],
        [".agents/skills/3d-modeling/conditioning.md", "@automovie/exchange", "@automovie/film"],
        [".agents/skills/production/checks.md", "--only", "--missing-option"],
        [".agents/skills/production/checks.md", "--only", "--draft"],
        [".agents/skills/motion/custom-actions.md", "@automovie/motions/AGENTS.md", "@automovie/missing/AGENTS.md"],
        ["node_modules/@automovie/motions/AGENTS.md", "#recognize-a-hidden-calculation", "#missing-heading"],
      ] as const) {
        const changed = pages[page]!.replace(original, broken);
        assert.notEqual(changed, pages[page], original);
        const errors = instructionNavigation({ ...pages, [page]: changed }, check);
        assert.ok(
          errors.some((error) => error.includes(page) && error.includes(broken)),
          JSON.stringify({ page, broken, errors }),
        );
      }
      const orphan = ".agents/skills/orphan.md";
      assert.deepEqual(instructionNavigation({ ...pages, [orphan]: "# Orphan" }, check),
        [`Unreachable from AGENTS.md: ${orphan}`]);
      const loop = ".agents/skills/loop.md";
      assert.deepEqual(instructionNavigation({
        "AGENTS.md": `[loop](${loop})`, [loop]: "[back](../../AGENTS.md)",
      }, check), [`Cycle: AGENTS.md -> ${loop} -> AGENTS.md`]);
    });
  });

  test("reinstalling identical pages writes neither the pages nor their record", () => {
    for (const size of [8, 16]) {
      withRoot((root) => {
        const files = Object.fromEntries(Array.from({ length: size }, (_, i) =>
          [`.agents/skills/${i}/SKILL.md`, `# Page ${i}\n`]));
        const first = installInstructions(root, files);
        const write = vi.spyOn(fs, "writeFileSync");
        syncBuiltinESMExports();
        try {
          assert.deepEqual(installInstructions(root, files), first);
          assert.equal(write.mock.calls.length, 0);
          files[PAGE] = "Added\n";
          installInstructions(root, files);
          assert.deepEqual(write.mock.calls.map(([target]) => target),
            [path.join(root, PAGE), path.join(root, INSTRUCTION_RECORD)]);
        } finally {
          write.mockRestore();
          syncBuiltinESMExports();
        }
      });
    }
  });
  test("brings unchanged pages to the new version and removes those it drops", () => {
    withRoot((root: string): void => {
      assert.deepEqual(installInstructions(root, EARLIER), {
        ...NOTHING,
        written: Object.keys(EARLIER),
      });
      assert.deepEqual(installInstructions(root, LATER), {
        ...NOTHING,
        written: Object.keys(LATER),
        removed: [DROPPED],
      });
      for (const [relative, text] of Object.entries(LATER))
        assert.equal(read(root, relative), text);
      assert.equal(fs.existsSync(path.join(root, ".agents/skills/dropped")), false);
    });
  });

  test("keeps a skill the user added, beside shipped pages and in its own folder", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      const added: string[] = [
        ".agents/skills/mine/SKILL.md",
        ".agents/skills/dropped/mine.md",
      ];
      for (const relative of added) write(root, relative, "# Mine\n");
      assert.deepEqual(installInstructions(root, LATER).removed, [DROPPED]);
      for (const relative of added) assert.equal(read(root, relative), "# Mine\n");
    });
  });

  test("keeps a shipped page the user changed, through later updates too", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      write(root, PAGE, "# Motion\n\nMine.\n");
      for (const files of [LATER, EARLIER, LATER]) {
        assert.deepEqual(installInstructions(root, files).changed, [PAGE]);
        assert.equal(read(root, PAGE), "# Motion\n\nMine.\n");
      }
      fs.rmSync(path.join(root, PAGE));
      assert.deepEqual(installInstructions(root, LATER).changed, []);
      assert.equal(read(root, PAGE), LATER[PAGE]);
    });
  });

  test("keeps a changed page the new version drops, and never takes it back", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      write(root, DROPPED, "# Mine\n");
      assert.deepEqual(installInstructions(root, LATER), {
        ...NOTHING,
        written: Object.keys(LATER),
        retired: [DROPPED],
      });
      assert.deepEqual(installInstructions(root, LATER).retired, []);
      assert.equal(read(root, DROPPED), "# Mine\n");
    });
  });

  test("keeps instructions no installation recorded, and accepts those already current", () => {
    withRoot((root: string): void => {
      write(root, "AGENTS.md", "# My rules\n");
      write(root, PAGE, LATER[PAGE]!);
      assert.deepEqual(installInstructions(root, LATER), {
        ...NOTHING,
        written: [PAGE],
        changed: ["AGENTS.md"],
      });
      assert.equal(read(root, "AGENTS.md"), "# My rules\n");
    });
  });

  test("takes line endings a checkout changed for no change", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      for (const [relative, text] of Object.entries(EARLIER))
        write(root, relative, text.replaceAll("\n", "\r\n"));
      assert.deepEqual(installInstructions(root, LATER), {
        ...NOTHING,
        written: Object.keys(LATER),
        removed: [DROPPED],
      });
    });
  });

  test("refuses a damaged record before changing a file", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      for (const damaged of ["<<<<<<< ours", "[]", "null", '{"AGENTS.md":1}',
        ...["oops", "a".repeat(63), "g".repeat(64), "B".repeat(64)].map(
          (digest) => JSON.stringify({ "AGENTS.md": digest }),
        ),
      ]) {
        write(root, INSTRUCTION_RECORD, damaged);
        assert.throws(() => installInstructions(root, LATER), /is not a record AutoMovie wrote/u);
        assert.equal(read(root, INSTRUCTION_RECORD), damaged);
        for (const [relative, text] of Object.entries(EARLIER))
          assert.equal(read(root, relative), text);
      }
    });
  });

  test("leaves a workspace production, which has no instructions of its own, as it is", () => {
    withRoot((root: string): void => {
      assert.deepEqual(installInstructions(root, {}), NOTHING);
      assert.deepEqual(fs.readdirSync(root), []);
    });
  });

  test("never scans custom skill folders when checking dropped instructions", () => {
    withRoot((root: string): void => {
      installInstructions(root, EARLIER);
      write(root, ".agents/skills/custom/nested/note.md", "# Custom\n");
      const readdir = vi.spyOn(fs, "readdirSync");
      syncBuiltinESMExports();
      try {
        // Reinstalling the same file set drops nothing and scans zero folders.
        assert.deepEqual(installInstructions(root, EARLIER).removed, []);
        assert.equal(readdir.mock.calls.length, 0);
        // Control: dropping a recorded page still removes it without scanning custom folders.
        assert.deepEqual(installInstructions(root, LATER).removed, [DROPPED]);
        assert.equal(
          readdir.mock.calls.some(([dir]): boolean => String(dir).includes("custom")),
          false,
        );
        assert.equal(read(root, ".agents/skills/custom/nested/note.md"), "# Custom\n");
      } finally {
        readdir.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });
});

/** Read Host's registry through the same help entry a production calls. */
async function hostOptions(): Promise<Map<string, Set<string>>> {
  const host: IProductionHost = require("@automovie/host/executable");
  let output = "";
  const write = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    output += String(chunk);
    return true;
  });
  async function help(...args: string[]): Promise<string> {
    output = "";
    const argv = ["node", "automovie", ...args, "--help"];
    assert.equal(await host.run(argv, PACKAGE_ROOT, __filename), 0);
    return output;
  }
  try {
    const commands = new Map<string, Set<string>>();
    for (const [, name] of (await help()).matchAll(/^  ([a-z-]+) +/gmu)) {
      const text = await help(name!);
      const options = new Set(
        [...text.matchAll(/^  (--[\w-]+)/gmu)].map((match) => match[1]!),
      );
      if (text.includes("AutoMovieRenderCapturePlanKeys"))
        for (const key of AutoMovieRenderCapturePlanKeys) options.add(`--${key}`);
      commands.set(name!, options);
    }
    return commands;
  } finally {
    write.mockRestore();
  }
}

/** Resolve script aliases before checking an option against its own command. */
function commandErrors(
  code: string,
  sourceLine: string,
  scripts: Record<string, string>,
  commands: Map<string, Set<string>>,
): string[] {
  if (code.startsWith("--")) {
    const invocation = /`((?:pnpm exec )?automovie [\w-]+|pnpm (?:run )?[\w:-]+)\b/u.exec(sourceLine)?.[1];
    if (invocation) code = `${invocation} ${code}`;
  }
  const script = /^pnpm (?:run )?([\w:-]+)(?!\S)/u.exec(code)?.[1];
  let line = code.replace(/^pnpm exec /u, "");
  if (script && script !== "exec") {
    if (!Object.hasOwn(scripts, script)) return [`${script} (missing script)`];
    line = code.replace(/^pnpm (?:run )?[\w:-]+/u, scripts[script]!);
  }
  const name = /^automovie ([\w-]+)/u.exec(line)?.[1];
  if (name && !commands.has(name)) return [`${name} (missing command)`];
  if (!name && !line.startsWith("--")) return [];
  const options = name ? [commands.get(name)!] : [...commands.values()];
  const errors: string[] = [];
  for (const [flag] of line.matchAll(/--[\w-]+/gu))
    if (flag !== "--help" && !options.some((set) => set.has(flag)))
      errors.push(`${line} (unknown option ${flag})`);
  return errors;
}

function installedPages(files: Record<string, string>): Record<string, string> {
  const pages: Record<string, string> = {};
  withRoot((root) => {
    const instructions = Object.fromEntries(
      Object.entries(files).filter(([file]) => AutoMovieCliScaffold.isInstruction(file)),
    );
    installInstructions(root, instructions);
    for (const file of Object.keys(instructions)) pages[file] = read(root, file);
  });
  return pages;
}

function read(root: string, relative: string): string {
  return fs.readFileSync(path.join(root, relative), "utf8");
}

function write(root: string, relative: string, text: string): void {
  const file: string = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function withRoot(run: (root: string) => void): void {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-instructions-")),
  );
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
