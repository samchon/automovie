import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { AutoMovieCliScaffold, type AutoMovieCommand } from "../index.ts";

describe("AutoMovieCliScaffold", () => {
  test("derives portable npm names from the target basename", () => {
    const names: readonly [string, string][] = [
      ["my-film_2.0", "my-film_2.0"],
      [path.join("Parent Dir", "My Film (2026)"), "my-film-2026"],
      ["_hidden.", "hidden"],
      ["..dots--", "dots"],
      ["___", "automovie-examples"],
      ["", "automovie-examples"],
      ["a".repeat(300), "a".repeat(214)],
    ];
    for (const [directory, expected] of names)
      assert.equal(AutoMovieCliScaffold.deriveProjectName(directory), expected);
  });

  test("prefers a supplied name, prompts in place, and derives names elsewhere", () => {
    const cwd: string = path.resolve("Workspace Root");
    for (const directory of [".", "./", cwd])
      assert.equal(AutoMovieCliScaffold.selectProjectName({ directory, cwd }), undefined);
    for (const directory of [".", "films"])
      assert.equal(
        AutoMovieCliScaffold.selectProjectName({ directory, cwd, name: "studio" }),
        "studio",
      );
    assert.equal(
      AutoMovieCliScaffold.selectProjectName({ directory: "films/My Film", cwd }),
      "my-film",
    );
    assert.equal(
      AutoMovieCliScaffold.selectProjectName({ directory: "../Other", cwd }),
      "other",
    );
  });

  test("admits create options around one workspace target", () => {
    const expected: AutoMovieCommand = {
      command: "create",
      directory: ".",
      workspace: true,
      force: true,
      name: " studio ",
    };
    assert.deepEqual(
      AutoMovieCliScaffold.readCreateArguments([
        "--name", " studio ", ".", "--force", "--workspace",
      ]),
      expected,
    );
  });

  test("splits add targets into a known family and an unpadded segment", () => {
    const cases: readonly [readonly string[], AutoMovieCommand][] = [
      [
        ["shorts/kickboxing"],
        { command: "add", family: "shorts", directory: "kickboxing", force: false },
      ],
      [
        ["--force", "series/napoleon", "--name", "napoleon-imperator"],
        {
          command: "add",
          family: "series",
          directory: "napoleon",
          force: true,
          name: "napoleon-imperator",
        },
      ],
    ];
    for (const [args, expected] of cases)
      assert.deepEqual(AutoMovieCliScaffold.readAddArguments(args), expected);
  });

  test("explains invalid create target and option forms", () => {
    const cases: readonly [readonly string[], RegExp][] = [
      [[], /exactly one target directory; received 0/u],
      [[" "], /non-blank target directory/u],
      [["one", "two"], /exactly one target directory; received 2/u],
      [["project", "--language", "english"], /accepts --workspace/u],
      [["-project"], /\.\/-project/u],
      [["project", "--force", "--force"], /--force may be supplied only once/u],
      [["project", "--workspace", "--workspace"], /--workspace may be supplied only once/u],
      ...[[], ["--force"], [" "]].map(
        (value: string[]): [string[], RegExp] => [
          ["project", "--name", ...value],
          /--name needs one non-blank/u,
        ],
      ),
      [["project", "--name", "a", "--name", "b"], /--name may be supplied only once/u],
    ];
    for (const [args, reason] of cases)
      assert.throws(() => AutoMovieCliScaffold.readCreateArguments(args), reason);
  });

  test("explains invalid add targets and disallowed options", () => {
    const cases: readonly [readonly string[], RegExp][] = [
      [[], /received 0/u],
      [["shorts/a", "series/b"], /received 2/u],
      ...["kickboxing", "features/kickboxing", "shorts/a/b"].map(
        (target: string): [string[], RegExp] => [[target], /shorts\/<name> or series\/<name>/u],
      ),
      ...["shorts/", "shorts/..", "shorts/a:b"].map(
        (target: string): [string[], RegExp] => [[target], /portable directory name/u],
      ),
      [["shorts/ padded"], /without surrounding spaces/u],
      [["shorts/a", "--workspace"], /accepts --name and --force/u],
      [["shorts/a", "--force", "--force"], /--force may be supplied only once/u],
    ];
    for (const [args, reason] of cases)
      assert.throws(() => AutoMovieCliScaffold.readAddArguments(args), reason);
  });
});
