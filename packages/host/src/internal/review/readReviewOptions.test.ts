import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { readReviewOptions } from "./readReviewOptions";

describe("readReviewOptions", () => {
  const file: readonly [string, string] = ["file", "film.mp4"];
  const mark: readonly [string, string] = ["mark", "old/review.json"];
  const at: readonly [string, string] = ["at", "0.12"];
  const note: readonly [string, string] = ["note", "Review the hands"];
  const url: readonly [string, string] = ["url", "http://127.0.0.1:5173/"];
  const from: readonly [string, string] = ["from", "0.1"];
  const to: readonly [string, string] = ["to", "0.2"];
  const pick: readonly [string, string] = ["pick", "0.42:0.61,0.5:0.9"];
  const module: readonly [string, string] = ["module", "src/subjects.ts"];
  const props: readonly [string, string] = ["props", "case.json"];
  const reviewer: readonly [string, string] = ["reviewer", "Director"];
  const decision: readonly [string, string] = ["decision", "accepted"];

  test("admits a local inspector recording and keeps its path and duration", () => {
    const cases: readonly [string, string, number, string | null][] = [
      ["http://127.0.0.1:5173/?subject=starter", "12.5", 12.5, null],
      ["http://localhost:5173/", "90000", 90_000, "media/review"],
    ];
    for (const [address, duration, seconds, out] of cases) {
      const input: [string, string][] = [
        ["url", address],
        ["seconds", duration],
      ];
      if (out !== null) input.push(["out", out]);
      const result: AutoMovieHostReview.IOptions = readReviewOptions(
        new Map(input),
      );
      assert.ok(result.type === "inspector");
      assert.equal(result.url, address);
      assert.equal(result.out, out);
      assert.ok(Math.abs(result.seconds - seconds) <= 1e-12);
    }
  });

  test("keeps the budget the user gives for the page's preparation, and none otherwise", () => {
    const base: [string, string][] = [
      ["url", "http://127.0.0.1:5173/"],
      ["seconds", "3"],
    ];
    const given: AutoMovieHostReview.IOptions = readReviewOptions(
      new Map([...base, ["timeout-ms", "1800000"]]),
    );
    assert.ok(given.type === "inspector");
    assert.equal(given.timeout, 1_800_000);
    const absent: AutoMovieHostReview.IOptions = readReviewOptions(
      new Map(base),
    );
    assert.ok(absent.type === "inspector");
    assert.equal(absent.timeout, undefined);
    assert.throws(
      () => readReviewOptions(new Map([...base, ["timeout-ms", "0"]])),
      /Review --timeout-ms "0" is not a whole number/u,
    );
  });

  test("refuses incomplete, nonlocal and out-of-budget inspector requests", () => {
    const cases: readonly [ReadonlyArray<readonly [string, string]>, RegExp][] =
      [
        [[["seconds", "3"]], /needs --url/u],
        [[url], /--seconds/u],
        [
          [
            ["url", "http://example.com/"],
            ["seconds", "3"],
          ],
          /on this machine/u,
        ],
        [
          [
            ["url", "https://127.0.0.1/"],
            ["seconds", "3"],
          ],
          /on this machine/u,
        ],
        ...["0", "-1", "1e999", "soon"].map(
          (
            seconds: string,
          ): [ReadonlyArray<readonly [string, string]>, RegExp] => [
            [url, ["seconds", seconds]],
            /is not a number of seconds above 0$/u,
          ],
        ),
        [[url, ["seconds", "3"], module], /^Error: Review --url takes no --module$/u],
      ];
    for (const [input, reason] of cases)
      assert.throws(() => readReviewOptions(new Map(input)), reason);
  });

  test("distinguishes point, interval and replay operations and preserves pick inputs", () => {
    const cases: readonly [
      ReadonlyArray<readonly [string, string]>,
      AutoMovieHostReview.IOptions["type"],
    ][] = [
      [[file, at, note], "create"],
      [[file, at, note, reviewer, decision, ["viewed", "still"]], "create"],
      [[file, at, note, pick, module, props], "create"],
      [
        [file, from, to, note, reviewer, decision, ["viewed", "listening"]],
        "create",
      ],
      [
        [mark, file, from, to, reviewer, decision, ["viewed", "playback"]],
        "rebind",
      ],
      [[mark], "replay"],
      [[["file", "archive.mp4"], mark], "replay"],
    ];
    for (const [input, expected] of cases)
      assert.equal(readReviewOptions(new Map(input)).type, expected);

    const picked: AutoMovieHostReview.IOptions = readReviewOptions(
      new Map([file, at, note, pick, module, props]),
    );
    assert.ok(picked.type === "create");
    assert.deepEqual(
      [picked.pick, picked.view, picked.module, picked.props],
      ["0.42:0.61,0.5:0.9", undefined, "src/subjects.ts", "case.json"],
    );
    const side: AutoMovieHostReview.IOptions = readReviewOptions(
      new Map([file, at, note, pick, module, ["view", "scene/side"]]),
    );
    assert.ok(side.type === "create");
    assert.equal(side.view, "scene/side");
    const plain: AutoMovieHostReview.IOptions = readReviewOptions(
      new Map([file, at, note]),
    );
    assert.ok(
      !("pick" in plain) && !("module" in plain) && !("props" in plain),
    );

  });

  test("refuses conflicting review positions and incomplete review or pick options", () => {
    const cases: readonly [ReadonlyArray<readonly [string, string]>, RegExp][] =
      [
        [[file, at, from, to], /--at excludes/u],
        [[file, at, note, decision], /together/u],
        [
          [file, at, note, reviewer, decision, ["viewed", "listening"]],
          /--viewed listening needs --from and --to/u,
        ],
        [
          [file, from, to, note, reviewer, decision, ["viewed", "still"]],
          /--viewed still needs --at/u,
        ],
        [
          [file, at, note, reviewer, decision, ["viewed", "toString"]],
          /--viewed takes one of still, playback, listening$/u,
        ],
        [[mark, at], /Review --at, --from and --to need --file/u],
        [[file, at, note, url], /^Error: Review --file or --mark takes no --url$/u],
        [[mark, note], /explicit position/u],
        [[file, from, to, note, pick, module], /with --at/u],
        [[file, at, note, pick], /--module/u],
        [[file, at, note, pick, props], /--props needs --module/u],
        [[file, at, note, module], /add --pick/u],
        [[file, at, note, ["view", "side"]], /--view places a pick/u],
        [[mark, pick], /--pick needs --file and --at/u],
      ];
    for (const [input, reason] of cases)
      assert.throws(() => readReviewOptions(new Map(input)), reason);
  });
});
