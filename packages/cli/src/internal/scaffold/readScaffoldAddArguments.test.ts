import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readScaffoldAddArguments } from "./readScaffoldAddArguments";

test("splits add targets into a known family and an unpadded segment", () => {
  const cases: readonly [readonly string[], IAutoMovieCommand][] = [
    [
      ["shorts/kickboxing"],
      {
        command: "add",
        family: "shorts",
        directory: "kickboxing",
        force: false,
      },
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
    assert.deepEqual(readScaffoldAddArguments(args), expected);
});

test("explains invalid add targets and disallowed options", () => {
  const cases: readonly [readonly string[], RegExp][] = [
    [[], /received 0/u],
    [["shorts/a", "series/b"], /received 2/u],
    ...["kickboxing", "features/kickboxing", "shorts/a/b"].map(
      (target: string): [string[], RegExp] => [
        [target],
        /shorts\/<name> or series\/<name>/u,
      ],
    ),
    ...["shorts/", "shorts/..", "shorts/a:b"].map(
      (target: string): [string[], RegExp] => [
        [target],
        /portable directory name/u,
      ],
    ),
    [["shorts/ padded"], /without surrounding spaces/u],
    [["shorts/a", "--workspace"], /accepts --name and --force/u],
    [["shorts/a", "--force", "--force"], /--force may be supplied only once/u],
  ];
  for (const [args, reason] of cases)
    assert.throws(() => readScaffoldAddArguments(args), reason);
});
