import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliCommand, type AutoMovieCommand } from "../index.ts";

describe("AutoMovieCliCommand.readArguments", () => {
  test("admits standalone help and version aliases", () => {
    const cases: readonly [readonly string[], AutoMovieCommand][] = [
      [[], { command: "help" }],
      [["-h"], { command: "help" }],
      [["--help"], { command: "help" }],
      [["-v"], { command: "version" }],
      [["--version"], { command: "version" }],
    ];
    for (const [args, expected] of cases)
      assert.deepEqual(AutoMovieCliCommand.readArguments(args), expected);
  });

  test("routes scaffold commands to their typed requests", () => {
    const cases: readonly [readonly string[], AutoMovieCommand][] = [
      [
        ["create", "studio"],
        {
          command: "create",
          directory: "studio",
          workspace: false,
          force: false,
        },
      ],
      [
        ["add", "shorts/film"],
        { command: "add", family: "shorts", directory: "film", force: false },
      ],
    ];
    for (const [args, expected] of cases)
      assert.deepEqual(AutoMovieCliCommand.readArguments(args), expected);
  });

  test("forwards production arguments in their original order", () => {
    const cases: readonly [
      Extract<AutoMovieCommand, { args: string[] }>["command"],
      readonly string[],
    ][] = [
      ["capture", ["--module", "scene.ts", "--at", "1,2", "--views", "front;top"]],
      ["inspect", ["--module", "scene.ts", "--port", "5174"]],
      ["render", ["--module", "scene.ts"]],
      ["review", ["--url", "http://127.0.0.1:5173/", "--seconds", "5"]],
      ["check", [
        "--subject", "walk", "--subject", "delivery", "--require", "handoff", "--json",
      ]],
      ["physics", ["input.ts", "take.amphys"]],
      ["candidate", ["open", "--output", "take"]],
      ["motion-take", ["save", "take.ts", "take.json", "0.5"]],
      ["test", ["--include", "walk", "--exclude=turn"]],
      ["build", ["--outDir", "out"]],
    ];
    for (const [command, args] of cases)
      assert.deepEqual(AutoMovieCliCommand.readArguments([command, ...args]), {
        command,
        args,
      });
  });

  test("leaves an empty request to the receiving production command", () => {
    for (const command of ["capture", "inspect", "check", "test", "build"] as const)
      assert.deepEqual(AutoMovieCliCommand.readArguments([command]), {
        command,
        args: [],
      });
  });

  test("refuses unknown commands and flags used beside another token", () => {
    for (const command of ["unknown", "start", "sync", "inspect-external"])
      assert.throws(
        () => AutoMovieCliCommand.readArguments([command]),
        /See automovie --help\./u,
      );
    for (const flag of ["--help", "--version", "-v"])
      assert.throws(
        () => AutoMovieCliCommand.readArguments([flag, "extra"]),
        { message: flag + " must be the only argument." },
      );
  });
});
