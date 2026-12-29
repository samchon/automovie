import { readReviewOptions } from "./readReviewOptions";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
} from "@automovie/render";
import assert from "node:assert/strict";
import nodeFs from "node:fs";
import * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { AutoMovieHostFile } from "../../file/AutoMovieHostFile";
import { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import { createRenderReport } from "../test/render/createRenderReport";
import { reviewPublishedFile } from "./reviewPublishedFile";

describe("reviewPublishedFile", () => {
  /** One native frame of the 24000/1001 grid, in seconds. */
  const frame: number = 1001 / 24_000;
  /** A report whose audit witnessed six frames, cut as repeat, middle, repeat. */
  interface IPublication {
    subject: string;
    video: string;
    status: string;
    source: { sha256: string };
    delivery: {
      source: { sha256: string };
      passed: boolean;
      expected: { frameCount: number; frameRate: number[] };
      streams: {
        video: {
          success: boolean;
          continuous: boolean;
          start: { ticks: number; timeBase: number[] };
          end: { ticks: number; timeBase: number[] };
        };
      };
    };
    cut: IAutoMovieCompilerFilm.ICutEntry[];
  }

  function row(
    entry: number,
    shotId: string,
    start: number,
    end: number,
    liveFrames: [number, number],
  ): IAutoMovieCompilerFilm.ICutEntry {
    const duration: number = end - start;
    const trim = { start: 0, end: duration, duration };
    return {
      type: "play", entryId: "play-" + entry, start, end,
      activeStart: start, activeEnd: end, liveFrames, filler: null,
      play: { shotId, playbackRate: 1, central: trim, trim, played: duration, transition: null },
    };
  }
  function publication(digest: string): IPublication {
    return createRenderReport({
      source: { file: ".render-fixture/film.mp4", sha256: digest },
      delivery: {
        source: { sha256: digest },
        passed: true,
        expected: { frameCount: 6, frameRate: [24_000, 1001] },
        streams: {
          video: {
            success: true,
            continuous: true,
            start: { ticks: 0, timeBase: [1, 24_000] },
            end: { ticks: 6006, timeBase: [1, 24_000] },
          },
        },
      },
      cut: [
        row(0, "repeat", 0, 2 * frame, [0, 2]),
        row(1, "middle", 2 * frame, 4 * frame, [2, 4]),
        row(2, "repeat", 4 * frame, 6 * frame, [4, 6]),
      ],
    });
  }
  const before: [string, string][] = [
    ["file", "film.mp4"],
    ["at", "0.18"],
    ["note", "The second repeat lands early"],
    ["out", "before"],
  ];

  interface IFixture {
    root: string;
    /** Write the film and a report bound to its bytes; returns the report to edit. */
    publish: (bytes: string) => Promise<IPublication>;
    writeReport: (report: unknown) => Promise<void>;
    review: (
      pairs: [string, string][],
      capture?: AutoMovieHostReview.IReviewFileProps["capture"],
    ) => Promise<IAutoMovieHostReviewObservation>;
  }

  async function withFilm(
    run: (fixture: IFixture) => Promise<void>,
  ): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-review-"),
    );
    const writeReport = (report: unknown): Promise<void> =>
      fs.writeFile(
        path.join(root, "render-report.json"),
        JSON.stringify(report),
      );
    try {
      await run({
        root,
        writeReport,
        publish: async (bytes: string) => {
          await fs.writeFile(path.join(root, "film.mp4"), bytes);
          const report = publication(
            await AutoMovieHostFile.hash(path.join(root, "film.mp4")),
          );
          await writeReport(report);
          return report;
        },
        review: (pairs, capture) => {
          const options: AutoMovieHostReview.IOptions = readReviewOptions(
            new Map(pairs),
          );
          assert.ok(options.type !== "inspector");
          return reviewPublishedFile({
            options,
            root,
            env: {},
            ...(capture === undefined ? {} : { capture }),
          });
        },
      });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  test.each([false, true])("checks the reviewed bytes after picking without rereading a settled film (replaced: %s)", async (replace) => {
    await withFilm(async ({ root, publish, review }) => {
      await publish("original");
      const file = path.join(root, "film.mp4");
      const receipt = path.join(root, "before", "review.json");
      const now = Date.now();
      const clock = vi.spyOn(Date, "now").mockReturnValue(now + 10_000);
      const reads = vi.spyOn(nodeFs, "createReadStream");
      syncBuiltinESMExports();
      try {
        const pending = review([...before, ["pick", "0.25:0.5"], ["module", "src/subjects.ts"]], async () => {
          if (replace) {
            const next = file + ".next";
            await fs.writeFile(next, "replaced");
            await fs.rename(next, file);
          }
          return { reason: "the module does not build" };
        });
        if (replace) {
          await assert.rejects(pending, { message: "The reviewed file changed during capture" });
          await assert.rejects(fs.stat(receipt), { code: "ENOENT" });
        } else {
          const mark = await pending;
          assert.deepEqual(JSON.parse(await fs.readFile(receipt, "utf8")), mark);
        }
        assert.equal(reads.mock.calls.filter(([target]) => target === file).length, replace ? 2 : 1);
      } finally {
        reads.mockRestore();
        clock.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("records the decoded frame and second cut occurrence of a point apart from the requested time", async () => {
    await withFilm(async ({ root, publish, review }) => {
      await publish("original");
      const first: IAutoMovieHostReviewObservation = await review(before);
      assert.deepEqual(first.requested, { from: 0.18, to: null });
      // 0.18 s falls in frame 4, which starts at 4004 ticks of 1/24000.
      assert.deepEqual(first.observed, {
        firstFrame: 4,
        endFrame: 5,
        frameCount: 6,
        start: { ticks: 4004, timeBase: [1, 24_000] },
        end: { ticks: 5005, timeBase: [1, 24_000] },
      });
      assert.deepEqual(first.cut, { success: true, entry: 2, shot: "repeat" });
      if (process.platform === "win32") {
        const alias: IAutoMovieHostReviewObservation = await review([
          ["file", "Film.MP4"],
          ["at", "0.18"],
          ["note", "Open the same publication with different casing"],
          ["out", "case-alias"],
        ]);
        assert.deepEqual(alias.observed, first.observed);
      }
      await fs.copyFile(
        path.join(root, "film.mp4"),
        path.join(root, "other.mp4"),
      );
      await assert.rejects(
        review([
          ["file", "other.mp4"],
          ["at", "0.18"],
          ["note", "A different path for the same bytes"],
          ["out", "copy"],
        ]),
      );
      const still: IAutoMovieHostReviewObservation = await review([
        ...before.filter(([key]): boolean => key !== "out"),
        ["out", "still"],
        ["reviewer", "Director"],
        ["decision", "accepted"],
        ["viewed", "still"],
      ]);
      assert.deepEqual(
        [still.viewed, still.requested, still.observed],
        ["still", first.requested, first.observed],
      );
    });
  });

  test("rebinds a mark to an explicit retake range of new bytes and keeps the original receipt", async () => {
    await withFilm(async ({ root, publish, writeReport, review }) => {
      await publish("original");
      const first: IAutoMovieHostReviewObservation = await review(before);
      const saved: string = await fs.readFile(
        path.join(root, "before", "review.json"),
        "utf8",
      );

      const retake = await publish("retake");
      await writeReport({
        ...retake,
        cut: [row(0, "replacement", 0, 6 * frame, [0, 6])],
      });
      // A replay tells that the bytes are others, then goes on to their frames.
      // These bytes are no video, so that second step ends here.
      const lines: string[] = [];
      const print: typeof process.stdout.write = process.stdout.write;
      process.stdout.write = ((text: string): boolean =>
        lines.push(text) !== 0) as typeof print;
      try {
        await assert.rejects(review([["mark", "before/review.json"]]));
      } finally {
        process.stdout.write = print;
      }
      const told: string = lines.join("");
      for (const part of [
        `Stale review file at ${path.join(root, "film.mp4")}. Expected SHA-256 ${first.sha256}`,
        "Original film.mp4, requested 0.18 s. Frame 4, PTS 4004–5005 at 1/24000 s per tick.",
        "Shot repeat is absent from the replacement cut",
        "review source: ",
      ])
        assert.ok(told.includes(part), part);
      retake.cut = [
        row(0, "new", 0, frame, [0, 1]),
        row(1, "repeat", frame, 3 * frame, [1, 3]),
        row(2, "middle", 3 * frame, 5 * frame, [3, 5]),
        row(3, "repeat", 5 * frame, 6 * frame, [5, 6]),
      ];
      await writeReport(retake);
      const rebound: IAutoMovieHostReviewObservation = await review([
        ["mark", "before/review.json"],
        ["file", "film.mp4"],
        ["from", "0.22"],
        ["to", "0.24"],
        ["reviewer", "Director"],
        ["viewed", "playback"],
        ["decision", "accepted"],
        ["out", "retake"],
      ]);
      assert.deepEqual(
        [
          rebound.cut,
          rebound.observed?.firstFrame,
          rebound.previous,
          rebound.note,
          rebound.decision,
          rebound.reviewer,
          rebound.viewed,
        ],
        [
          { success: true, entry: 3, shot: "repeat" },
          5,
          "before/review.json",
          first.note,
          "accepted",
          "Director",
          "playback",
        ],
      );
      assert.equal(
        await fs.readFile(path.join(root, "before", "review.json"), "utf8"),
        saved,
      );
    });
  });

  test("refuses a blocked publication or a place outside the film and keeps a missing cut or timing visible", async () => {
    await withFilm(async ({ publish, writeReport, review }) => {
      const report = await publish("original");
      await writeReport({ ...report, status: "blocked" });
      await assert.rejects(
        review([
          ...before.filter(([key]): boolean => key !== "out"),
          ["out", "blocked"],
        ]),
      );
      await writeReport(report);
      await assert.rejects(
        review([
          ["file", "film.mp4"],
          ["at", "0.26"],
          ["note", "After the last frame"],
          ["out", "outside"],
        ]),
        /^Error: Review position lies outside the published film's 0–0\.25025 s$/u,
      );
      await writeReport({ ...report, cut: [] });
      const noCut: IAutoMovieHostReviewObservation = await review([
        ...before.filter(([key]): boolean => key !== "out"),
        ["out", "no-cut"],
      ]);
      assert.deepEqual(
        [
          noCut.observed?.firstFrame,
          noCut.cut.success ? "resolved" : noCut.cut.type,
        ],
        [4, "unavailable"],
      );
      await writeReport({ ...report, delivery: null });
      const noTiming: IAutoMovieHostReviewObservation = await review([
        ...before.filter(([key]): boolean => key !== "out"),
        ["out", "no-timing"],
      ]);
      assert.deepEqual(
        [
          noTiming.observed,
          noTiming.cut.success ? "resolved" : noTiming.cut.type,
        ],
        [null, "unavailable"],
      );
      assert.notEqual(noTiming.unavailable, null);
    });
  });

  test("draws one cell of the picked view at the first observed frame for a pick and binds its record to the receipt", async () => {
    await withFilm(async ({ root, publish, review }) => {
      await publish("picked");
      // Points left of centre hit the actor until it moves; the others hit the floor.
      const stage = { moved: false };
      const drawn: AutoMovieHostReview.IPickCaptureInput[] = [];
      const capture: NonNullable<
        AutoMovieHostReview.IReviewFileProps["capture"]
      > = async (args) => {
        drawn.push(args);
        const values: Map<string, string> = new Map([
          ["subject", args.subject],
          ["at", String(args.seconds)],
          ["views", args.view],
          ["pick", args.points],
        ]);
        const out: string = args.out!;
        const planned = AutoMovieRenderCapture.plan({
          request: AutoMovieRenderCapture.parsePlanRequest(values),
          subject: {
            name: "scene",
            durationSeconds: 1,
            fps: 24,
            width: 4,
            height: 2,
            views: [],
            drawables: [],
            marks: [],
          },
          cuts: [],
        });
        assert.ok(planned.success, JSON.stringify(planned));
        const plan: IAutoMovieCapturePlan = planned.value;
        const captured = await AutoMovieRenderCapture.run({
          plan,
          draw: async (
            cell: IAutoMovieCaptureCell,
          ): Promise<IAutoMovieCaptureDrawing> => ({
            picture: {
              width: 4,
              height: 2,
              pixels: new Uint8ClampedArray(4 * 2 * 4).fill(255),
            },
            labels: [],
            picks: cell.request.pick.map(
              (
                point: IAutoMovieInspectionPickPoint,
              ): IAutoMovieInspectionPick => ({
                point,
                hits:
                  point.u < 0.5 && stage.moved
                    ? []
                    : [
                        {
                          path: point.u < 0.5 ? "actor/body" : "floor",
                          attributes:
                            point.u < 0.5
                              ? [
                                  { id: "node", label: "node", value: "actor" },
                                  { id: "bone", label: "bone", value: "hand" },
                                ]
                              : [{ id: "node", label: "node", value: "floor" }],
                          opaque: true,
                          depth: 5,
                          point: { x: 0, y: 0, z: 0 },
                          surface: {
                            path: point.u < 0.5 ? "actor/body" : "floor",
                            topology: `sha256:${"0".repeat(64)}`,
                            corner: 0,
                            barycentric: [1, 0, 0],
                          },
                        },
                      ],
                skipped: [],
              }),
            ),
          }),
          folder: await AutoMovieRenderCaptureFolder.open({
            storage: fs,
            root: out,
            round: null,
            compare: null,
          }),
          revision: "r",
          match: "cell",
        });
        assert.ok(captured.success, JSON.stringify(captured));
        const file: string = path.join(out, "record.json");
        return { file, text: await fs.readFile(file, "utf8") };
      };
      async function draw(args: AutoMovieHostReview.IPickCaptureInput): Promise<AutoMovieHostReview.IPickCaptureRecord> {
        const captured: Awaited<ReturnType<typeof capture>> = await capture(args);
        assert.ok("file" in captured);
        return captured;
      }
      const points: string = "0.25:0.5,0.75:0.9";
      // The capture hands over the record's text, so only the film is read from the disk.
      const streams = vi.spyOn(nodeFs, "createReadStream");
      syncBuiltinESMExports();
      let marked: IAutoMovieHostReviewObservation;
      let read: string[];
      try {
        marked = await review(
          [
            ["file", "film.mp4"],
            ["at", "0.18"],
            ["note", "The cup goes through her hand"],
            ["pick", points],
            ["module", "src/subjects.ts"],
            ["out", "picked"],
          ],
          capture,
        );
        read = streams.mock.calls.map(([file]): string => path.basename(String(file)));
      } finally {
        streams.mockRestore();
        syncBuiltinESMExports();
      }
      assert.ok(read.includes("film.mp4"));
      assert.ok(!read.includes("record.json"), read.join());
      const seconds: number = 4004 / 24_000;
      assert.deepEqual(drawn, [
        {
          module: "src/subjects.ts",
          props: null,
          out: path.join(root, "picked", "pick"),
          subject: "scene",
          seconds,
          view: "film",
          points,
        },
      ]);
      assert.deepEqual(
        [
          marked.picks?.source,
          marked.picks?.seconds,
          marked.picks?.points,
          marked.picks?.record,
          marked.picks?.results.map((result) =>
            result.hits.map((hit) => [
              hit.path,
              ...hit.attributes.map(({ value }) => value),
            ]),
          ),
        ],
        [
          "current-source",
          seconds,
          [
            { u: 0.25, v: 0.5 },
            { u: 0.75, v: 0.9 },
          ],
          "picked/pick/record.json",
          [[["actor/body", "actor", "hand"]], [["floor", "floor"]]],
        ],
      );
      assert.equal(
        marked.picks?.sha256,
        await AutoMovieHostFile.hash(
          path.join(root, "picked", "pick", "record.json"),
        ),
      );
      assert.deepEqual(
        AutoMovieHostReview.readObservation(
          JSON.parse(
            await fs.readFile(path.join(root, "picked", "review.json"), "utf8"),
          ),
        ),
        marked,
      );

      await assert.rejects(
        review(
          [
            ["file", "film.mp4"],
            ["at", "0.18"],
            ["note", "Off the picture"],
            ["pick", "1.2:0.5"],
            ["module", "src/subjects.ts"],
            ["out", "outside"],
          ],
          capture,
        ),
      );
      await assert.rejects(fs.stat(path.join(root, "outside", "review.json")), {
        code: "ENOENT",
      });

      // A cell that was not drawn costs the picks and never the mark.
      const undrawn: IAutoMovieHostReviewObservation = await review(
        [
          ["file", "film.mp4"],
          ["at", "0.18"],
          ["note", "The module does not build"],
          ["pick", points],
          ["module", "src/subjects.ts"],
          ["out", "undrawn"],
        ],
        async () => ({ reason: "the module does not build" }),
      );
      assert.equal("picks" in undrawn, false);
      assert.deepEqual(
        JSON.parse(await fs.readFile(path.join(root, "undrawn", "review.json"), "utf8")),
        undrawn,
      );

      const plain: IAutoMovieHostReviewObservation = await review(
        [...before.filter(([key]): boolean => key !== "out"), ["out", "plain"]],
        capture,
      );
      assert.deepEqual(
        Object.keys(
          JSON.parse(
            await fs.readFile(path.join(root, "plain", "review.json"), "utf8"),
          ),
        ),
        [
          "version",
          "subject",
          "file",
          "sha256",
          "note",
          "reviewer",
          "decision",
          "viewed",
          "requested",
          "observed",
          "unavailable",
          "cut",
          "previous",
        ],
      );
      assert.deepEqual([plain.picks, drawn.length], [undefined, 2]);

      // The pick record's own request, replayed as capture tokens, reproduces the receipt's picks.
      const recorded: { request: [string, string][] } = JSON.parse(
        await fs.readFile(
          path.join(root, "picked", "pick", "record.json"),
          "utf8",
        ),
      );
      const again = await draw({
        module: "src/subjects.ts",
        props: null,
        out: path.join(root, "reproduced"),
        subject: new Map(recorded.request).get("subject")!,
        seconds: Number(new Map(recorded.request).get("at")),
        view: marked.picks!.view!,
        points: new Map(recorded.request).get("pick")!,
      });
      assert.deepEqual(
        JSON.parse(again.text).rows[0].picks,
        marked.picks?.results,
      );

      // A rebind to a re-rendered file picks the earlier points again.
      await publish("picked again");
      stage.moved = true;
      const repicked: IAutoMovieHostReviewObservation = await review(
        [
          ["mark", "picked/review.json"],
          ["file", "film.mp4"],
          ["at", "0.18"],
          ["out", "repicked"],
        ],
        capture,
      );
      assert.deepEqual(
        [
          repicked.picks?.points,
          repicked.picks?.module,
          repicked.picks?.record,
          repicked.picks?.results.map((result) =>
            result.hits.map((hit) => hit.path),
          ),
        ],
        [
          marked.picks?.points,
          "src/subjects.ts",
          "repicked/pick/record.json",
          [[], ["floor"]],
        ],
      );
    });
  });
});
