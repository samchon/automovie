import type {
  IAutoMovieRetainedFrameError,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { readCaptureRetainedFrames } from "./readCaptureRetainedFrames";

describe("readCaptureRetainedFrames", () => {
  const still: Buffer = Buffer.from("retained still bytes");
  const fileSha256: string = "a".repeat(64);

  function hash(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
  }

  interface IRow {
    frame: number;
    file: string;
    fileSha256: string;
    view?: string;
    camera?: string;
  }

  function row(props: IRow): object {
    return {
      success: true,
      time: { seconds: props.frame / 10, frame: props.frame },
      view: props.view ?? "file",
      pass: "beauty",
      file: props.file,
      fileSha256: props.fileSha256,
      ...(props.camera === undefined ? {} : { camera: props.camera }),
    };
  }

  /** A complete decoded record whose clock addresses native frames 3 and 4. */
  function decoded(rows: readonly IRow[]): object {
    return {
      state: "complete",
      subject: { name: "clip" },
      rows: rows.map(row),
      video: {
        presentation: {
          success: true,
          fileSha256,
          streamIndex: 2,
          timeBase: [1, 1000],
          frames: [
            { frame: 3, ticks: 500 },
            { frame: 4, ticks: 800 },
          ],
        },
      },
    };
  }

  async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-retained-frames-"),
    );
    try {
      await fs.writeFile(path.join(root, "frame-3.png"), still);
      await fs.writeFile(path.join(root, "frame-4.png"), still);
      await run(root);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  async function write(root: string, record: object): Promise<string> {
    const bytes: Buffer = Buffer.from(JSON.stringify(record));
    await fs.writeFile(path.join(root, "record.json"), bytes);
    return hash(bytes);
  }

  function video(
    root: string,
    recordSha256: string,
  ): AutoMovieHostCapture.IReadRetainedFramesProps {
    return {
      root,
      record: "record.json",
      recordSha256,
      subject: "clip",
      source: { type: "video", fileSha256, streamIndex: 2 },
      view: "file",
      pass: "beauty",
      fromFrame: 3,
      endFrame: 5,
    };
  }

  test("refuses an empty range and an unaddressable source before reading", async () => {
    const base: AutoMovieHostCapture.IReadRetainedFramesProps = video(
      path.join(os.tmpdir(), "automovie-retained-absent"),
      fileSha256,
    );
    const cases: readonly [
      Partial<AutoMovieHostCapture.IReadRetainedFramesProps>,
      RegExp,
    ][] = [
      [{ fromFrame: -1 }, /nonempty native frame range/u],
      [{ fromFrame: 3, endFrame: 3 }, /nonempty native frame range/u],
      [
        { source: { type: "drawn", projectionKey: "" } },
        /exact projection key/u,
      ],
      [
        { source: { type: "video", fileSha256, streamIndex: -1 } },
        /nonnegative stream index/u,
      ],
    ];
    for (const [change, reason] of cases)
      await assert.rejects(
        readCaptureRetainedFrames({ ...base, ...change }),
        reason,
      );
  });

  test("returns verified decoded frames with their decoder timestamps", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const record: object = decoded([
        { frame: 3, file: "frame-3.png", fileSha256: hash(still) },
        { frame: 4, file: "frame-4.png", fileSha256: "b".repeat(64) },
      ]);
      const recordSha256: string = await write(root, record);
      const before: Buffer = await fs.readFile(path.join(root, "record.json"));
      assert.deepEqual(
        await readCaptureRetainedFrames(video(root, recordSha256)),
        [
          {
            success: true,
            value: {
              frame: 3,
              picture: {
                file: path.join(root, "frame-3.png"),
                fileSha256: hash(still),
                inspection: "",
                presentation: { ticks: 500, timeBase: [1, 1000] },
              },
            },
          },
          unavailable(4, "The stored PNG does not match its byte digest."),
        ],
      );
      assert.deepEqual(
        await fs.readFile(path.join(root, "record.json")),
        before,
      );
    });
  });

  test("answers every frame of a range of 300", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const recordSha256: string = await write(
        root,
        decoded([{ frame: 3, file: "frame-3.png", fileSha256: hash(still) }]),
      );
      const found = await readCaptureRetainedFrames({
        ...video(root, recordSha256),
        fromFrame: 0,
        endFrame: 300,
      });
      assert.deepEqual(
        found.map((result) => result.value.frame),
        Array.from({ length: 300 }, (_, frame: number): number => frame),
      );
      assert.deepEqual(
        found.filter((result) => result.success).map((result) => result.value.frame),
        [3],
      );
    });
  });

  test("reports each frame that cannot be addressed or read exactly", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const cases: readonly [readonly IRow[], number, string][] = [
        [
          [
            {
              frame: 3,
              file: "frame-3.png",
              fileSha256: hash(still),
              view: "film",
            },
          ],
          3,
          "No still matched the view, pass and source.",
        ],
        [
          [
            { frame: 3, file: "frame-3.png", fileSha256: hash(still) },
            { frame: 3, file: "frame-4.png", fileSha256: hash(still) },
          ],
          3,
          "More than one still matched the requested frame.",
        ],
        [
          [{ frame: 3, file: "../frame-3.png", fileSha256: hash(still) }],
          3,
          "The still does not have a local PNG name and byte digest.",
        ],
        [
          [{ frame: 3, file: "absent.png", fileSha256: hash(still) }],
          3,
          "The stored PNG could not be read (ENOENT).",
        ],
        [
          [{ frame: 5, file: "frame-3.png", fileSha256: hash(still) }],
          5,
          "The selected frame has no exact decoder timestamp.",
        ],
      ];
      for (const [rows, frame, reason] of cases) {
        const recordSha256: string = await write(root, decoded(rows));
        assert.deepEqual(
          await readCaptureRetainedFrames({
            ...video(root, recordSha256),
            fromFrame: frame,
            endFrame: frame + 1,
          }),
          [unavailable(frame, reason)],
        );
      }
    });
  });

  test("refuses a changed record, another subject or stream, an incomplete record, a record that is not JSON and a drawn query of a decoded record", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const rows: readonly IRow[] = [
        { frame: 3, file: "frame-3.png", fileSha256: hash(still) },
      ];
      const recordSha256: string = await write(root, decoded(rows));
      const props: AutoMovieHostCapture.IReadRetainedFramesProps = video(
        root,
        recordSha256,
      );
      const cases: readonly [
        AutoMovieHostCapture.IReadRetainedFramesProps,
        RegExp,
      ][] = [
        [{ ...props, recordSha256: "0".repeat(64) }, /expected SHA-256/u],
        [{ ...props, subject: "other" }, /complete subject other/u],
        [
          { ...props, source: { type: "video", fileSha256, streamIndex: 1 } },
          /expected file and stream/u,
        ],
        [
          { ...props, source: { type: "drawn", projectionKey: "camera" } },
          /cannot qualify as a drawn camera projection/u,
        ],
      ];
      for (const [request, reason] of cases)
        await assert.rejects(readCaptureRetainedFrames(request), reason);
      const running: string = await write(root, {
        ...decoded(rows),
        state: "running",
      });
      await assert.rejects(
        readCaptureRetainedFrames({ ...props, recordSha256: running }),
        /complete subject clip/u,
      );
      // The expected digest of bytes that are not JSON names the record.
      const text: Buffer = Buffer.from("not json");
      await fs.writeFile(path.join(root, "record.json"), text);
      await assert.rejects(
        readCaptureRetainedFrames({ ...props, recordSha256: hash(text) }),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.message === `${path.join(root, "record.json")} is not JSON` &&
          error.cause instanceof SyntaxError,
      );
    });
  });

  test("makes the projection key of a camera once, however many stills it drew", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // The camera moves at frame 10, and comes back at frame 20.
      const cameras: readonly string[] = Array.from({ length: 30 }, (_: unknown, frame: number): string =>
        frame >= 10 && frame < 20 ? "far" : "near");
      const asked: (string | null)[] = [];
      const request = AutoMovieRenderCapture.formatPlanRequest(
        AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams("subject=hero")),
      );
      const recordSha256: string = await write(root, {
        state: "complete",
        subject: { name: "hero" },
        request,
        rows: cameras.map((camera: string, frame: number): object =>
          row({ frame, file: "frame-3.png", fileSha256: hash(still), camera, view: "film" })),
      });
      const found = await readCaptureRetainedFrames({
        root,
        record: "record.json",
        recordSha256,
        subject: "hero",
        source: { type: "drawn", projectionKey: "key of near" },
        view: "film",
        pass: "beauty",
        fromFrame: 0,
        endFrame: cameras.length,
        render: {
          AutoMovieRenderCapture,
          AutoMovieRenderInspectionCamera: {
            recordedProjectionKey: (camera: string | null): string => {
              asked.push(camera);
              return `key of ${camera}`;
            },
          },
        },
      });
      assert.deepEqual(asked, ["near", "far"]);
      assert.deepEqual(
        found.map(({ success }): boolean => success),
        cameras.map((camera: string): boolean => camera === "near"),
      );
    });
  });

  test("Bind asynchronous capture to immutable camera and shot identity", async () => {
    await withRoot(async (root) => {
      const request = AutoMovieRenderCapture.formatPlanRequest(
        AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams("subject=hero")),
      );
      const record = {
        state: "complete", subject: { name: "hero" }, request,
        rows: ["near", "far"].map((camera, index) => row({
          frame: 3, view: "film", camera, file: `frame-${3 + index}.png`, fileSha256: hash(still),
        })),
      };
      const lookup = {
        root, record: "record.json", recordSha256: await write(root, record),
        subject: "hero", view: "film", pass: "beauty", fromFrame: 3, endFrame: 4,
        source: { type: "drawn" as const, projectionKey: "near" },
        render: {
          AutoMovieRenderCapture,
          AutoMovieRenderInspectionCamera: { recordedProjectionKey: (camera: string | null) => camera },
        },
      };
      const first = AutoMovieHostCapture.readRetainedFrames(lookup);
      lookup.source.projectionKey = "far";
      lookup.pass = "depth";
      lookup.recordSha256 = "0".repeat(64);
      const [result] = await first;
      assert.ok(result?.success);
      assert.equal(result.value.picture?.file, path.join(root, "frame-3.png"));
      await assert.rejects(AutoMovieHostCapture.readRetainedFrames(lookup),
        /does not match its expected SHA-256/u);
      lookup.recordSha256 = await write(root, record);
      lookup.pass = "beauty";
      const [changed] = await AutoMovieHostCapture.readRetainedFrames(lookup);
      assert.ok(changed?.success);
      assert.equal(changed.value.picture?.file, path.join(root, "frame-4.png"));
      await fs.writeFile(path.join(root, "frame-4.png"), "tampered");
      const [tampered] = await AutoMovieHostCapture.readRetainedFrames(lookup);
      assert.ok(tampered && !tampered.success);
      assert.equal(tampered.value?.picture, null);
    });
  });

  test("selects drawn stills by projection key and names the inspection that changed their pixels", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const render: AutoMovieHostCapture.IRetainedRender = {
        AutoMovieRenderCapture,
        AutoMovieRenderInspectionCamera: {
          recordedProjectionKey: (camera: string | null): string | null =>
            camera,
        },
      };
      function drawn(query: string | null): object {
        return {
          state: "complete",
          subject: { name: "hero" },
          ...(query === null
            ? {}
            : {
                request: AutoMovieRenderCapture.formatPlanRequest(
                  AutoMovieRenderCapture.parsePlanRequest(
                    new URLSearchParams(query),
                  ),
                ),
              }),
          rows: [
            {
              frame: 3,
              file: "frame-3.png",
              fileSha256: hash(still),
              camera: "near",
            },
            {
              frame: 3,
              file: "frame-4.png",
              fileSha256: hash(still),
              camera: "far",
            },
          ].map((value: IRow): object => row({ ...value, view: "film" })),
        };
      }
      async function lookup(
        query: string | null,
      ): ReturnType<typeof readCaptureRetainedFrames> {
        return readCaptureRetainedFrames({
          root,
          record: "record.json",
          recordSha256: await write(root, drawn(query)),
          subject: "hero",
          source: { type: "drawn", projectionKey: "near" },
          view: "film",
          pass: "beauty",
          fromFrame: 3,
          endFrame: 4,
          render,
        });
      }
      const expected = (
        inspection: string,
      ): IAutoMovieResult<
        AutoMovieHostCapture.IRetainedFrameValue,
        IAutoMovieRetainedFrameError
      > => ({
        success: true,
        value: {
          frame: 3,
          picture: {
            file: path.join(root, "frame-3.png"),
            fileSha256: hash(still),
            inspection,
          },
        },
      });
      assert.deepEqual(await lookup("subject=hero"), [expected("")]);
      assert.deepEqual(await lookup("subject=hero&shade=clay"), [expected("")]);
      assert.deepEqual(await lookup("subject=hero&label=hero"), [
        expected("label=hero"),
      ]);
      await assert.rejects(lookup(null), /does not record the request/u);
    });
  });
});

function unavailable(
  frame: number,
  reason: string,
): IAutoMovieResult.IFailure<
  AutoMovieHostCapture.IRetainedFrameValue,
  IAutoMovieRetainedFrameError
> {
  return {
    success: false,
    value: { frame, picture: null },
    errors: [
      {
        domain: "inspection",
        kind: "retained-frame",
        severity: "error",
        path: `frames[${frame}]`,
        value: frame,
        expected: "One checked PNG at the requested frame address",
        reason,
        fix: "Select the recorded view, pass and source or capture this frame again",
      },
    ],
  };
}
