import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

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
