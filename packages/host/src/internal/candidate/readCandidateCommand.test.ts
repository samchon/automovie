import assert from "node:assert/strict";
import { test } from "vitest";

import { readCandidateCommand } from "./readCandidateCommand";

const NOW: string = "2026-05-20T10:15:30.000Z";
const PRESENT: readonly string[] = [
  "present",
  "--output",
  "harbor--s01",
  "--mode",
  "playback",
  "--scope",
  "opening twenty seconds",
  "--decision",
  "accept",
];

test("candidate intake keeps the injected time and each repeated observation", () => {
  assert.deepEqual(
    readCandidateCommand(
      [
        ...PRESENT,
        "--file",
        "media/first.mp4",
        "--unresolved",
        "color",
        "--unresolved",
        "levels",
        "--cost",
        "0.25",
        "--cost-unit",
        "tokens",
      ],
      NOW,
    ),
    {
      type: "present",
      output: "harbor--s01",
      source: { type: "file", file: "media/first.mp4" },
      observed: { mode: "playback", scope: "opening twenty seconds" },
      decision: "accept",
      unresolved: ["color", "levels"],
      cost: { amount: 0.25, unit: "tokens" },
      at: NOW,
    },
  );
});

test("candidate presentation refuses ambiguous source and incomplete cost input", () => {
  const cases: readonly [readonly string[], RegExp][] = [
    [[], /--report or --file/u],
    [["--file", "a", "--report", "b"], /--report or --file/u],
    [["--file", "a", "--cost", "2"], /--cost and --cost-unit together/u],
    [
      ["--file", "a", "--cost=-2", "--cost-unit", "USD"],
      /--cost must be a nonnegative decimal/u,
    ],
  ];
  for (const [tokens, reason] of cases)
    assert.throws(
      () => readCandidateCommand([...PRESENT, ...tokens], NOW),
      reason,
    );
});

test("candidate intake takes any well-formed commission and refuses unknown closed values", () => {
  const open = (commission: string, production: string): readonly string[] => [
    "open",
    "--output",
    "a",
    "--commission",
    commission,
    "--production",
    production,
  ];
  const opened = readCandidateCommand(open("sound-mix", "assisted"), NOW);
  assert.ok(opened.type === "change" && opened.change.type === "open");
  assert.equal(opened.change.commission, "sound-mix");
  assert.throws(
    () => readCandidateCommand(open("sound mix", "assisted"), NOW),
    /--commission must have 1 to 64 letters/u,
  );
  assert.throws(
    () => readCandidateCommand(open("asset", "constructor"), NOW),
    /--production must be one of independent, assisted: constructor/u,
  );
});

test("candidate names its operations and points to help", () => {
  assert.throws(() => readCandidateCommand([], NOW), {
    message:
      /^candidate needs one of open, present, request, complete or rate\.\nSee automovie candidate --help\.$/u,
  });
  assert.throws(() => readCandidateCommand(["publish"], NOW), {
    message: /^Unknown command: publish\nSee automovie candidate --help\.$/u,
  });
});

test("each candidate operation refuses the options of another", () => {
  const cases: readonly [readonly string[], string][] = [
    [["open", "--output", "a", "--note", "n"], "open takes no --note"],
    [[...PRESENT, "--type", "revision"], "present takes no --type"],
    [["complete", "--output", "a", "--cost", "1"], "complete takes no --cost"],
  ];
  for (const [tokens, reason] of cases)
    assert.throws(() => readCandidateCommand(tokens, NOW), {
      message: `candidate ${reason}`,
    });
});
