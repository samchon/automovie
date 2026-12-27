import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHostCommand } from "./IHostCommand";
import type { IHostCommandContext } from "./IHostCommandContext";
import { formatHostCommandHelp } from "./formatHostCommandHelp";
import { formatHostHelp } from "./formatHostHelp";
import { runHostCommand } from "./runHostCommand";

test("runs the named command once with its tokens in order, even after a refusal", async (): Promise<void> => {
  const calls: IHostCommandContext[] = [];
  const commands: readonly IHostCommand[] = [
    recorder("draw", calls, 1),
    recorder("send", calls, 0),
  ];
  const first: readonly string[] = Object.freeze([
    "node", "automovie", "draw", "--subject", "two words", "--help",
  ]);
  const second: readonly string[] = Object.freeze([
    "node", "automovie", "send", "--out", "장면 1",
  ]);
  assert.equal(await runHostCommand(commands, first, "film", "bin"), 1);
  assert.equal(await runHostCommand(commands, second, "other", "cli"), 0);
  assert.deepEqual(
    calls.map(({ root, args, executable }: IHostCommandContext) => ({
      root,
      args,
      executable,
    })),
    [
      {
        root: "film",
        args: ["--subject", "two words", "--help"],
        executable: "bin",
      },
      { root: "other", args: ["--out", "장면 1"], executable: "cli" },
    ],
  );
});

test.each(["SIGINT", "SIGTERM"] as const)(
  "aborts the command signal on the first %s, leaves a repeat to Node, and cleans up listeners",
  async (signalName: "SIGINT" | "SIGTERM"): Promise<void> => {
    const other: "SIGINT" | "SIGTERM" =
      signalName === "SIGINT" ? "SIGTERM" : "SIGINT";
    const priorSignal = process.rawListeners(signalName);
    const priorOther = process.rawListeners(other);
    let captured: AbortSignal | undefined;
    let listenersAfterFirst: number = -1;
    let otherAfterFirst: number = -1;
    const command: IHostCommand = {
      name: "work",
      summary: "Work until aborted.",
      forms: ["work"],
      options: [],
      async run(context: IHostCommandContext): Promise<number> {
        captured = context.signal;
        assert.ok(captured !== undefined);
        assert.equal(captured.aborted, false);
        const added = process
          .rawListeners(signalName)
          .filter((listener) => !priorSignal.includes(listener));
        assert.equal(added.length, 1);
        added[0]!.call(process, signalName);
        listenersAfterFirst = process
          .rawListeners(signalName)
          .filter((listener) => !priorSignal.includes(listener)).length;
        otherAfterFirst = process
          .rawListeners(other)
          .filter((listener) => !priorOther.includes(listener)).length;
        return captured.aborted ? 1 : 0;
      },
    };
    const exit: number = await runHostCommand(
      [command],
      ["node", "automovie", "work"],
      "film",
      "bin",
    );
    assert.equal(exit, 1);
    assert.equal(captured?.aborted, true);
    assert.equal(listenersAfterFirst, 0);
    assert.equal(otherAfterFirst, 0);
    assert.deepEqual(process.rawListeners(signalName), priorSignal);
    assert.deepEqual(process.rawListeners(other), priorOther);
  },
);

test("writes help from the records and answers a lone help flag without running a command", async (): Promise<void> => {
  const calls: IHostCommandContext[] = [];
  const commands: readonly IHostCommand[] = [
    {
      ...recorder("draw", calls, 0),
      options: [
        {
          name: "rate",
          value: "<n>",
          text: "Samples per second.",
          default: "7",
        },
        { name: "tag", value: "<id>", text: "A label.", repeats: true },
        { name: "quiet", value: null, text: "Print nothing." },
        {
          name: "depth",
          value: "<n>",
          text: "Levels.",
          modes: [
            { name: "--tree", request: [] },
            { name: "--list", request: [] },
          ],
        },
        {
          name: "tree",
          value: null,
          text: "Draw a tree.",
          modes: [{ name: "--tree", request: [] }],
        },
      ],
    },
    recorder("send", calls, 0),
  ];
  const list: string = formatHostHelp(commands);
  assert.match(list, /draw +Summary of draw\./u);
  assert.match(list, /send +Summary of send\./u);
  const one: string = formatHostCommandHelp(commands[0]!);
  assert.match(one, /--rate <n> +Samples per second\. \[default: 7\]/u);
  assert.match(one, /--tag <id> +A label\. Repeatable\.\n/u);
  assert.match(one, /--quiet +Print nothing\.\n/u);
  assert.match(one, /--depth <n> +Levels\. \(--tree or --list only\)\n/u);
  assert.match(one, /--tree +Draw a tree\.\n/u);
  assert.doesNotMatch(one, /Summary of send/u);
  for (const flag of ["-h", "--help"])
    for (const tokens of [[flag], ["draw", flag]])
      assert.equal(
        await runHostCommand(
          commands,
          ["node", "automovie", ...tokens],
          "film",
          "bin",
        ),
        0,
      );
  assert.deepEqual(calls, []);
});

test("refuses a missing or unknown command by name", async (): Promise<void> => {
  for (const name of ["", "paint"])
    await assert.rejects(
      runHostCommand(
        [recorder("draw", [], 0)],
        ["node", "automovie", ...(name === "" ? [] : [name])],
        "film",
        "bin",
      ),
      { message: `Unknown command "${name}". See automovie --help.` },
    );
});

/** A command that records what it receives. */
function recorder(
  name: string,
  calls: IHostCommandContext[],
  status: number,
): IHostCommand {
  return {
    name,
    summary: `Summary of ${name}.`,
    forms: [name],
    options: [],
    run: async (context: IHostCommandContext): Promise<number> => {
      calls.push(context);
      return status;
    },
  };
}
