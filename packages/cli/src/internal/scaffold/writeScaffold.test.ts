import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { type IAutoMovieCliScaffoldProps, AutoMovieCliScaffold } from "../../scaffold";
import { INSTRUCTION_RECORD } from "./INSTRUCTION_RECORD";
import { digestInstruction } from "./digestInstruction";
import { renderScaffoldNextSteps } from "./renderScaffoldNextSteps";
import { writeScaffold } from "./writeScaffold";

const PRODUCTION: IAutoMovieCliScaffoldProps = { kind: "production", name: "demo-film", title: "demo film" };

describe("writeScaffold", () => {
  test("writes every scaffold file into a missing directory and reports them in code-unit order before the next steps", () => {
    withRoot((root: string): void => {
      const directory: string = path.join(root, "film");
      const files: Record<string, string> = AutoMovieCliScaffold.create(PRODUCTION);
      const report: string = writeScaffold(directory, PRODUCTION, false);
      for (const [relative, content] of Object.entries(files))
        assert.equal(fs.readFileSync(path.join(directory, relative), "utf8"), content, relative);
      // The scaffold lists a folder's shared skill pages before its own pages;
      // the report lists every path in one order.
      const listed: string = Object.keys(files)
        .sort()
        .map((relative: string): string => `  ${relative}`)
        .join("\n");
      assert.equal(
        report,
        `Scaffolded ${Object.keys(files).length} files into ${directory}\n\n${listed}` +
          renderScaffoldNextSteps(directory, "production", false),
      );
      assert.ok(
        report.includes(
          "  2. Run pnpm run dev and open the address it prints to play the films; a new production has only the empty starter film.\n",
        ),
      );
    });
  });

  test("refuses a nonempty directory without force and writes nothing", () => {
    withRoot((root: string): void => {
      fs.writeFileSync(path.join(root, "notes.txt"), "mine");
      assert.throws(() => writeScaffold(root, PRODUCTION, false), /is not empty; pass --force/u);
      assert.deepEqual(fs.readdirSync(root), ["notes.txt"]);
    });
  });

  test("with force updates the instructions it wrote, removes those this version no longer ships and keeps every other existing file", () => {
    withRoot((root: string): void => {
      const files: Record<string, string> = AutoMovieCliScaffold.create(PRODUCTION);
      const relatives: string[] = Object.keys(files);
      const instruction: string | undefined = relatives.find((relative: string): boolean =>
        AutoMovieCliScaffold.isInstruction(relative),
      );
      const owned: string | undefined = relatives.find(
        (relative: string): boolean =>
          AutoMovieCliScaffold.isInstruction(relative) === false && relative !== "pnpm-workspace.yaml",
      );
      assert.ok(instruction !== undefined && owned !== undefined);
      // A page an earlier version shipped, alone in its folder.
      const retired: string = ".agents/skills/retired/page.md";
      assert.equal(retired in files, false);
      for (const relative of [instruction, owned, retired, "notes.txt"]) {
        fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
        fs.writeFileSync(path.join(root, relative), "edited");
      }
      record(root, { [instruction]: "edited", [retired]: "edited" });

      const report: string = writeScaffold(root, PRODUCTION, true);
      assert.equal(fs.readFileSync(path.join(root, instruction), "utf8"), files[instruction]);
      assert.equal(fs.readFileSync(path.join(root, owned), "utf8"), "edited");
      assert.equal(fs.readFileSync(path.join(root, "notes.txt"), "utf8"), "edited");
      assert.equal(fs.existsSync(path.join(root, ".agents/skills/retired")), false);
      assert.ok(report.includes(`Scaffolded ${relatives.length - 1} files into ${root}\n\n`));
      assert.ok(report.includes(`\n\nKept 1 existing project file\n\n  ${owned}`));
      assert.ok(report.includes(`\n\nRemoved 1 instruction file this version no longer ships\n\n  ${retired}\n`));
      // An update keeps the production's repository and films.
      assert.ok(report.endsWith(renderScaffoldNextSteps(root, "production", true)));
      assert.equal(report.includes("git init"), false);
      assert.equal(report.includes("a new production has only the empty starter film"), false);
    });
  });

  test("with force keeps instructions the user changed and says so", () => {
    withRoot((root: string): void => {
      writeScaffold(root, PRODUCTION, false);
      const retired: string = ".agents/skills/retired/page.md";
      fs.mkdirSync(path.join(root, ".agents/skills/retired"));
      for (const relative of ["AGENTS.md", retired]) fs.writeFileSync(path.join(root, relative), "mine");
      record(root, { "AGENTS.md": "shipped", [retired]: "shipped" });

      const report: string = writeScaffold(root, PRODUCTION, true);
      for (const relative of ["AGENTS.md", retired])
        assert.equal(fs.readFileSync(path.join(root, relative), "utf8"), "mine");
      assert.match(report, /\n\nKept 1 instruction file whose text is not the one AutoMovie last wrote here; [^\n]+\n\n  AGENTS\.md\n/u);
      assert.ok(report.includes(`\n\nKept 1 changed instruction file this version no longer ships\n\n  ${retired}\n`));
      assert.equal(report.includes("Removed"), false);
    });
  });

  test("replaces a case-only instruction rename before writing the new page", (): void => {
    withRoot((root: string): void => {
      const files: Record<string, string> = AutoMovieCliScaffold.create(PRODUCTION);
      const page: string | undefined = Object.keys(files).find(
        (relative: string): boolean => relative.startsWith(".agents/skills/") && relative.endsWith("/SKILL.md"),
      );
      assert.ok(page);
      const skill: string = path.posix.dirname(page);
      const folder: string = path.join(root, skill);
      const retired: string = path.posix.join(skill, "skill.md");
      assert.equal(Object.hasOwn(files, retired), false);
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(root, retired), "old instructions");
      record(root, { [retired]: "old instructions" });

      const report: string = writeScaffold(root, PRODUCTION, true);
      // A case-insensitive lookup alone would also find the old spelling.
      const entries: string[] = fs.readdirSync(folder);
      assert.ok(entries.includes("SKILL.md"));
      assert.equal(entries.includes("skill.md"), false);
      assert.equal(fs.readFileSync(path.join(root, page), "utf8"), files[page]);
      assert.ok(report.includes(`\n\nRemoved 1 instruction file this version no longer ships\n\n  ${retired}\n`));
    });
  });

  test("with force lists the removed instructions in code-unit order whatever the locale", () => {
    withRoot((root: string): void => {
      // A locale order puts `a.md` first; code units put the capital first.
      const retired: string[] = [".agents/skills/retired/a.md", ".agents/skills/retired/B.md"];
      for (const relative of retired) {
        fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
        fs.writeFileSync(path.join(root, relative), "edited");
      }
      record(root, Object.fromEntries(retired.map((relative: string): [string, string] => [relative, "edited"])));

      const report: string = writeScaffold(root, PRODUCTION, true);
      assert.ok(
        report.includes(
          "\n\nRemoved 2 instruction files this version no longer ships\n\n" +
            "  .agents/skills/retired/B.md\n  .agents/skills/retired/a.md\n",
        ),
      );
    });
  });

  test("with force removes nothing from a workspace production, which ships no instructions", () => {
    withRoot((root: string): void => {
      const props: IAutoMovieCliScaffoldProps = {
        kind: "workspace-production",
        name: "demo-film",
        title: "demo film",
        member: "demo",
      };
      const local: string = path.join(root, ".agents", "skills", "notes.md");
      fs.mkdirSync(path.dirname(local), { recursive: true });
      fs.writeFileSync(local, "mine");

      const report: string = writeScaffold(root, props, true);
      assert.equal(fs.readFileSync(local, "utf8"), "mine");
      assert.equal(report.includes("Removed"), false);
    });
  });

  test("with force completes an existing workspace file's catalogs and lists it as written", () => {
    withRoot((root: string): void => {
      const props: IAutoMovieCliScaffoldProps = {
        kind: "workspace",
        name: "demo-workspace",
        title: "demo workspace",
      };
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const source: string = "packages:\n  - movies/*/*\n";
      fs.writeFileSync(file, source);

      const report: string = writeScaffold(root, props, true);
      assert.equal(
        fs.readFileSync(file, "utf8"),
        AutoMovieCliScaffold.renderWorkspace({ type: "complete", directory: root, source }),
      );
      assert.ok(report.includes("\n  pnpm-workspace.yaml"));
      assert.equal(report.includes("Kept"), false);
    });
  });

  test("with force refuses an existing non-directory target before modifying pnpm-workspace.yaml", () => {
    withRoot((root: string): void => {
      const workspaceFile: string = path.join(root, "pnpm-workspace.yaml");
      const source: string = "packages:\n  - movies/*\n";
      fs.writeFileSync(workspaceFile, source);
      const target: string = path.join(root, "notes.txt");
      fs.writeFileSync(target, "plain file");
      const props: IAutoMovieCliScaffoldProps = {
        kind: "workspace-production",
        name: "notes",
        title: "notes",
        member: "notes.txt",
      };
      assert.throws(
        () => writeScaffold(target, props, true, workspaceFile),
        /not a directory/u,
      );
      assert.equal(fs.readFileSync(workspaceFile, "utf8"), source);
      assert.equal(fs.readFileSync(target, "utf8"), "plain file");
    });
  });

  test("with force validates an existing broken pnpm-workspace.yaml before writing any file", () => {
    withRoot((root: string): void => {
      const workspaceFile: string = path.join(root, "pnpm-workspace.yaml");
      const broken: string = "catalogs: [\n";
      fs.writeFileSync(workspaceFile, broken);
      assert.throws(
        () => writeScaffold(root, PRODUCTION, true),
        /pnpm-workspace\.yaml/u,
      );
      assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
      assert.equal(fs.readFileSync(workspaceFile, "utf8"), broken);
    });
  });
});

/** Leave the record of an installation that wrote these texts. */
function record(root: string, texts: Readonly<Record<string, string>>): void {
  fs.writeFileSync(
    path.join(root, INSTRUCTION_RECORD),
    JSON.stringify(
      Object.fromEntries(
        Object.entries(texts).map(([relative, text]): [string, string] => [relative, digestInstruction(text)]),
      ),
    ),
  );
}

function withRoot(run: (root: string) => void): void {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-scaffold-")));
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
