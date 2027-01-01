import { AutoMovieCompiler } from "@automovie/compiler";
import { takeSequence } from "../test/takeSequence";
import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { IRenderDeliveryHost } from "../test/cli/IRenderDeliveryHost";
import type { IAutoMovieHostCaptureSessionInput } from "../../capture/IAutoMovieHostCaptureSessionInput";

import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieResult,
  IAutoMovieControlRecord,
  IAutoMovieCompilerFilm,
  IAutoMovieDialogueLipSync,
  IAutoMovieDrawCall,
  IAutoMovieDrawnFilmCameras,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import {
  AutoMovieRenderDelivery,
  AutoMovieRenderMp4SrgbColour,
  AutoMovieRenderVideo,
} from "@automovie/render";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { setImmediate } from "node:timers/promises";
import { describe, test } from "vitest";

import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import { createRenderDeliveryHost } from "../test/cli/createRenderDeliveryHost";
import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";
import { createRenderIdentityReader } from "./createRenderIdentityReader";
import { renderVideoImplementation } from "./renderVideoImplementation";

describe("render progress", () => {
  test("reports the requested and acknowledged frames of a draw that stops, keeping the published film", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      const published: Buffer = await fs.readFile(host.video);
      host.state.sceneError = true;
      const passes: [string, number | undefined, number | undefined][] = [];
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(
        {
          ...host.input,
          observe(activity) {
            if (activity.stage === "draw-pass")
              passes.push([activity.type, activity.frame, activity.seconds]);
          },
          host: {
            ...host.input.host,
            async session(props) {
              const session = await host.input.host.session(props);
              return {
                ...session,
                // Each frame draws one pass, which names only its film second.
                async frame(seconds, ...rest) {
                  props.observe?.({
                    type: "requested",
                    stage: "draw-pass",
                    seconds,
                    pass: "beauty",
                  });
                  if (seconds === 0.5) throw new Error("Fixture draw stopped");
                  const pictures = await session.frame(seconds, ...rest);
                  props.observe?.({
                    type: "acknowledged",
                    stage: "draw-pass",
                    seconds,
                    pass: "beauty",
                    elapsedMilliseconds: 0,
                  });
                  return pictures;
                },
              };
            },
          },
        },
        host.run,
      );
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.equal(result.success, false);
      assert.equal(result.value?.report, failedReport);
      assert.equal(result.errors[0]?.kind, "draw");
      assert.match(result.errors[0]?.reason ?? "", /Fixture draw stopped/u);
      // The kept published film retains its published report untouched.
      assert.equal((await host.readReport()).status, "published");
      const draw = JSON.parse(await fs.readFile(failedReport, "utf8"));
      // Frames 0 and 1 are asked for together and frame 2 while frame 0 is
      // written. Frame 2 stops unacknowledged, frame 1 was the last one written
      // and each pass carries the frame it draws, not the latest one asked for.
      assert.deepEqual(
        draw.frames.map((frame: { index: number }) => frame.index),
        [0, 1],
      );
      assert.equal(draw.progress.frameCount, 4);
      assert.deepEqual(
        [draw.progress.requested.stage, draw.progress.requested.frame],
        ["draw-frame", 2],
      );
      assert.deepEqual(
        [draw.progress.acknowledged.stage, draw.progress.acknowledged.frame],
        ["write-frame", 1],
      );
      assert.deepEqual(
        [...passes].sort(
          (a, b) => a[2]! - b[2]! || Number(a[0] > b[0]) - Number(a[0] < b[0]),
        ),
        [
          ["acknowledged", 0, 0],
          ["requested", 0, 0],
          ["acknowledged", 1, 0.25],
          ["requested", 1, 0.25],
          ["requested", 2, 0.5],
        ],
      );
      assert.deepEqual(
        [
          draw.diagnostics.observedOutputFrames,
          draw.diagnostics.expectedOutputFrames,
          draw.diagnostics.unresolvedRequiredCoverage,
        ],
        [2, 4, true],
      );
      assert.deepEqual(await fs.readFile(host.video), published);
    });
  });

  test("gives the number of a frame to a pass only while that frame is being drawn", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const passes: (number | undefined)[] = [];
      const result = await renderVideoImplementation(
        {
          ...host.input,
          observe(activity) {
            if (activity.stage === "draw-pass") passes.push(activity.frame);
          },
          host: {
            ...host.input.host,
            async session(props) {
              const session = await host.input.host.session(props);
              return {
                ...session,
                async frame(seconds, ...rest) {
                  // Frame 0 is drawn and written before frame 3 is asked for.
                  if (seconds === 0.75)
                    props.observe?.({ type: "requested", stage: "draw-pass", seconds: 0, pass: "beauty" });
                  return session.frame(seconds, ...rest);
                },
              };
            },
          },
        },
        host.run,
      );
      assert.equal(result.success, true);
      assert.deepEqual(passes, [undefined]);
    });
  });

  test("retains a frame time until its frame and all associated passes are acknowledged", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const observed: [string, number | undefined, number, string | undefined][] = [];
      let frame0Acked!: () => void;
      const frame0Acknowledged = new Promise<void>((resolve) => { frame0Acked = resolve; });
      let frame0Written!: () => void;
      const frame0WriteAcknowledged = new Promise<void>((resolve) => { frame0Written = resolve; });
      const result = await renderVideoImplementation(
        {
          ...host.input,
          observe(activity) {
            if (activity.stage === "draw-pass")
              observed.push([activity.type, activity.frame, activity.seconds!, activity.pass]);
            if (
              activity.type === "acknowledged" &&
              activity.stage === "draw-frame" &&
              activity.frame === 0
            )
              frame0Acked();
            if (
              activity.type === "acknowledged" &&
              activity.stage === "write-frame" &&
              activity.frame === 0
            )
              frame0Written();
          },
          host: {
            ...host.input.host,
            async session(props) {
              const session = await host.input.host.session(props);
              let chain: Promise<void> = Promise.resolve();
              return {
                ...session,
                async frame(seconds, ...rest) {
                  const previous: Promise<void> = chain;
                  let release!: () => void;
                  chain = new Promise<void>((resolve) => { release = resolve; });
                  await previous;
                  try {
                    if (seconds === 0) {
                      props.observe?.({ type: "requested", stage: "draw-pass", seconds: 0, pass: "probe-a" });
                      props.observe?.({ type: "requested", stage: "draw-pass", seconds: 0, pass: "probe-b" });
                    } else if (seconds === 0.25) {
                      await frame0Acknowledged;
                      props.observe?.({ type: "acknowledged", stage: "draw-pass", seconds: 0, pass: "probe-a", elapsedMilliseconds: 0 });
                      props.observe?.({ type: "requested", stage: "draw-pass", seconds: 0, pass: "late" });
                    } else if (seconds === 0.5) {
                      props.observe?.({ type: "acknowledged", stage: "draw-pass", seconds: 0, pass: "probe-b", elapsedMilliseconds: 0 });
                      props.observe?.({ type: "acknowledged", stage: "draw-pass", seconds: 0, pass: "late", elapsedMilliseconds: 0 });
                    } else if (seconds === 0.75) {
                      await frame0WriteAcknowledged;
                      props.observe?.({ type: "requested", stage: "draw-pass", seconds: 0, pass: "after" });
                    }
                    return await session.frame(seconds, ...rest);
                  } finally {
                    release();
                  }
                },
              };
            },
          },
        },
        host.run,
      );
      assert.equal(result.success, true);
      assert.deepEqual(
        observed.filter(([type]) => type === "acknowledged"),
        [
          ["acknowledged", 0, 0, "probe-a"],
          ["acknowledged", 0, 0, "probe-b"],
          ["acknowledged", 0, 0, "late"],
        ],
      );
      assert.deepEqual(
        observed.filter(([type]) => type === "requested"),
        [
          ["requested", 0, 0, "probe-a"],
          ["requested", 0, 0, "probe-b"],
          ["requested", 0, 0, "late"],
          ["requested", undefined, 0, "after"],
        ],
      );
    });
  });

  test("names the mount request with no acknowledgement or frame count when the session cannot mount", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      const published: Buffer = await fs.readFile(host.video);
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(
        {
          ...host.input,
          host: {
            ...host.input.host,
            async session() {
              throw new Error("Fixture mount stopped");
            },
          },
        },
        host.run,
      );
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.equal(result.success, false);
      assert.equal(result.value?.report, failedReport);
      assert.equal(result.errors[0]?.path, "delivery.mount");
      assert.match(result.errors[0]?.reason ?? "", /Fixture mount stopped/u);
      assert.equal((await host.readReport()).status, "published");
      const mount = JSON.parse(await fs.readFile(failedReport, "utf8"));
      assert.deepEqual(
        [mount.status, mount.failure.phase, mount.progress.requested.stage],
        ["failed", "mount", "mount"],
      );
      assert.equal(mount.progress.acknowledged, null);
      assert.equal(mount.progress.frameCount, null);
      assert.deepEqual(mount.frames, []);
      assert.deepEqual(await fs.readFile(host.video), published);
    });
  });

  test("names the encode request after every frame is written when the encoder refuses", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      const published: Buffer = await fs.readFile(host.video);
      host.state.refuseEncode = true;
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await host.render();
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.equal(result.success, false);
      assert.equal(result.value?.report, failedReport);
      assert.equal(result.errors[0]?.kind, "encode");
      assert.match(
        result.errors[0]?.reason ?? "",
        /Fixture encoder refused input/u,
      );
      assert.equal((await host.readReport()).status, "published");
      const encode = JSON.parse(await fs.readFile(failedReport, "utf8"));
      assert.deepEqual(
        [encode.status, encode.failure.phase, encode.progress.requested.stage],
        ["failed", "encode", "encode"],
      );
      assert.deepEqual(
        [
          encode.progress.acknowledged.stage,
          encode.progress.acknowledged.frame,
        ],
        ["write-frame", 3],
      );
      assert.deepEqual(
        encode.frames.map((frame: { index: number }) => frame.index),
        [0, 1, 2, 3],
      );
      assert.deepEqual(await fs.readFile(host.video), published);
    });
  });

  test("keeps the publish result or the original refusal when session cleanup fails", async (): Promise<void> => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const cleanup: Error = new Error("Fixture close stopped");
      const input: AutoMovieHostRender.IRenderVideoInput = {
        ...host.input,
        host: {
          ...host.input.host,
          async session(
            props: IAutoMovieHostCaptureSessionInput,
          ): Promise<AutoMovieHostRender.IRenderVideoSession> {
            const session: AutoMovieHostRender.IRenderVideoSession =
              await host.input.host.session(props);
            return {
              ...session,
              async close(): Promise<void> {
                throw cleanup;
              },
            };
          },
        },
      };
      const published: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(input, host.run);
      assert.equal(published.success, true);
      assert.equal(published.value.video, host.video);
      assert.equal(published.warnings?.[0]?.kind, "cleanup");
      assert.equal(published.warnings?.[0]?.severity, "warning");
      assert.equal(published.warnings?.[0]?.value, cleanup);

      host.state.refuseEncode = true;
      const failed: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(input, host.run);
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.equal(failed.success, false);
      assert.equal(failed.value?.report, failedReport);
      assert.equal((await host.readReport()).status, "published");
      assert.match(
        failed.errors[0]?.reason ?? "",
        /Fixture encoder refused input/u,
      );
      assert.equal(failed.errors[1]?.kind, "cleanup");
      assert.equal(failed.errors[1]?.value, cleanup);

      // A subsequent successful render cleans up the stale failed report.
      host.state.refuseEncode = false;
      const republished = await host.render();
      assert.equal(republished.success, true);
      await assert.rejects(fs.access(failedReport));
    });
  });
});

describe("published cut", () => {
  /** At 4 fps a 0.6 s cut falls between frames 2 and 3, so the entries live on [0, 3) and [3, 4). */
  function schedule(withMissingCue?: IRenderDeliveryHost): IAutoMovieCompilerFilm.ISchedule {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const sequence = takeSequence(["shot:a", "shot:a"], 4);
      const input: IAutoMovieSequence = {
        ...sequence,
        rate: { numerator: 4, denominator: 1 },
        entries: sequence.entries.map((entry, index: number): IAutoMovieSequenceShot => {
          assert.equal(entry.type, "play");
          return {
            ...entry,
            ...(withMissingCue && { requiredEvents: ["missing"] }),
            trim: {
              type: "seconds",
              start: index === 0 ? 0 : 2, duration: index === 0 ? 0.6 : 0.4,
            },
          };
        }),
      };
      const prepared = withMissingCue && compiler.film.prepare(input);
      if (prepared) assert.ok(prepared.success);
      const plan = compiler.film.schedule(prepared?.value ?? input);
      assert(plan.success);
      if (withMissingCue) withMissingCue.state.scheduleFindings = plan.warnings;
      return plan.value;
    } finally {
      compiler.close();
    }
  }

  test("keeps the cut with its live frames beside the digest of the published film", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.schedule = schedule();
      await host.render();
      const published = await host.readReport();
      assert.equal(published.status, "published");
      assert.equal(
        published.source.sha256,
        host.sha256(await fs.readFile(host.video)),
      );
      assert.deepEqual(published.cut, host.state.schedule.deliveredCut);
      assert.deepEqual(host.state.schedule.deliveredCut.map((entry) => [
        entry.entryId, entry.play?.shotId, entry.start, entry.play?.played,
        entry.play?.trim.start, entry.liveFrames,
      ]), [
        ["play-0", "shot:a", 0, 0.6, 0, [0, 3]],
        ["play-1", "shot:a", 0.6, 0.4, 2, [3, 4]],
      ]);
    });
  });

  test("keeps each missing cue beside the delivered cut without blocking publication", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.schedule = schedule(host);
      const expected = host.state.scheduleFindings;
      assert.ok(expected);
      assert.deepEqual(expected.map((item) => item.producer), ["film.events", "film.events"]);
      assert.notDeepEqual(expected[0]!.path, expected[1]!.path);
      await host.render();
      const published = await host.readReport();
      assert.equal(published.status, "published");
      assert.deepEqual(published.cut, host.state.schedule.deliveredCut);
      assert.deepEqual(published.scheduleFindings, JSON.parse(JSON.stringify(expected)));
    });
  });

  test("writes no cut field for a subject without a cut", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      assert.equal("cut" in (await host.readReport()), false);
    });
  });

  test("replaces the earlier film by one that its audits find fault with, and says so in its report", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.schedule = schedule();
      await host.render();
      assert.deepEqual((await host.readReport()).findings, []);
      // A limited-range colour box differs from the profile of the delivery.
      host.state.encoded = host.silent(false);
      const found: string = await host.found();
      const report = await host.readReport();
      assert.equal(report.status, "published");
      assert.deepEqual(await fs.readFile(host.video), host.silent(false));
      assert.equal(report.source.sha256, host.sha256(host.silent(false)));
      assert.equal(report.findings.join("\n"), found);
      assert.match(found, /unsupported-video-profile\.color/u);
    });
  });
});

describe("render checkpoint resume", () => {
  test("reports live drawing for an opaque production and checks each new inspection", async () => {
    await withHost(async (host: IRenderDeliveryHost) => {
      const root = host.input.root;
      const snapshot = await createRenderIdentityReader({ root, env: {}, outputs: ["retained"] })();
      const input = {
        ...host.input,
        checkpoint: { directory: "retained", identity: snapshot.identity, rendererIdentity: "fixed" },
      };
      for (const sceneError of [false, true]) {
        host.state.sceneError = sceneError;
        const result = await renderVideoImplementation(input, host.run, undefined, snapshot);
        assert.ok(result.success);
        const report = await host.readReport();
        assert.equal(report.status, "published");
        assert.equal(report.checkpoint, undefined);
        const warning = result.warnings?.find(({ path }) => path === "delivery.checkpoint");
        assert.match(warning?.reason ?? "", /callbacks/);
        assert.ok(report.findings.includes(warning?.reason));
        assert.equal(report.findings.length > 1, sceneError);
      }
      assert.equal(host.state.sessionsClosed, 2);
    });
  });

  test("one checkpoint request governs both the draw and the reported identity", async () => {
    await withHost(async (host: IRenderDeliveryHost) => {
      const identity = "a".repeat(64);
      let reads = 0;
      let backgrounds = 0;
      const result = await renderVideoImplementation({
        ...host.input,
        delivery: DELIVERY_PROFILES.film,
        get background() { ++backgrounds; return "transparent" as const; },
        get checkpoint() {
          ++reads;
          return { identity: reads === 1 ? identity : "b".repeat(64), rendererIdentity: "fixture", directory: "retained" };
        },
      }, host.run);
      assert.ok(result.success);
      const report = await host.readReport();
      assert.deepEqual([reads, backgrounds, report.checkpoint.identity], [1, 0, identity]);
    });
  });

  test("redraws only the missing suffix after an interruption, then reencodes a complete checkpoint without the draw host", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      // Four native 4 fps samples: 0, 0.25, 0.5 and 0.75 s; the draw stops at 0.5 s.
      const attempted: number[] = [];
      const steer = { interrupted: true, unavailable: false, opened: 0 };
      const input: IRenderDeliveryHost["input"] = {
        ...host.input,
        checkpoint: {
          directory: "retained",
          identity: "1".repeat(64),
          rendererIdentity: "fixture-backend",
        },
        host: {
          ...host.input.host,
          async session(props) {
            ++steer.opened;
            if (steer.unavailable)
              throw new Error("Fixture draw host unavailable");
            const session = await host.input.host.session(props);
            return {
              ...session,
              async frame(seconds, ...rest) {
                attempted.push(seconds);
                if (steer.interrupted && seconds === 0.5)
                  throw new Error("Fixture stopped");
                return session.frame(seconds, ...rest);
              },
            };
          },
        },
      };
      const interrupted: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(input, host.run);
      assert.equal(interrupted.success, false);
      assert.equal(interrupted.value?.report, host.report);
      assert.match(interrupted.errors[0]?.reason ?? "", /Fixture stopped/u);
      const failed = await host.readReport();
      assert.deepEqual(attempted, [0, 0.25, 0.5]);
      assert.equal(failed.failure.phase, "draw");
      assert.deepEqual(failed.checkpoint.retainedFrames, [0, 1]);
      const lastWrite: Partial<typeof failed.progress.acknowledged> =
        { ...failed.progress.acknowledged };
      assert.ok(typeof lastWrite.elapsedMilliseconds === "number" &&
        Number.isFinite(lastWrite.elapsedMilliseconds) && lastWrite.elapsedMilliseconds >= 0);
      delete lastWrite.elapsedMilliseconds;
      assert.deepEqual(lastWrite, {
        type: "acknowledged",
        stage: "write-frame",
        frame: 1,
        seconds: 0.25,
        frameCount: 4,
      });
      assert.deepEqual(failed.progress.requested, {
        type: "requested",
        stage: "draw-frame",
        frame: 2,
        seconds: 0.5,
        frameCount: 4,
      });

      steer.interrupted = false;
      attempted.length = 0;
      await renderVideoImplementation(input, host.run);
      const resumed = await host.readReport();
      assert.deepEqual(
        [attempted, steer.opened, resumed.status],
        [[0.5, 0.75], 2, "published"],
      );
      assert.deepEqual(
        [resumed.checkpoint.retainedFrames, resumed.checkpoint.reusedFrames],
        [
          [0, 1, 2, 3],
          [0, 1],
        ],
      );
      assert.deepEqual(resumed.frames.slice(0, 2), failed.frames);
      const previous: Buffer = await fs.readFile(host.video);

      steer.unavailable = true;
      attempted.length = 0;
      await renderVideoImplementation(input, host.run);
      const reused = await host.readReport();
      assert.deepEqual([attempted, steer.opened], [[], 2]);
      assert.deepEqual(reused.checkpoint.reusedFrames, [0, 1, 2, 3]);
      assert.deepEqual(reused.frames, resumed.frames);
      assert.equal(reused.source.sha256, resumed.source.sha256);
      assert.deepEqual(await fs.readFile(host.video), previous);

      // A damaged stored frame is drawn again, and the film is the same.
      steer.unavailable = false;
      const kept: string = path.join(reused.checkpoint.directory, "frame-1.bin");
      await fs.appendFile(kept, "corruption");
      const repaired = await renderVideoImplementation(input, host.run);
      assert.ok(repaired.success);
      const set: string = kept.replace(".bin", ".damaged");
      const told = repaired.warnings?.find(({ path }) => path === "delivery.checkpoint");
      assert.equal(told?.value, set);
      const redone = await host.readReport();
      assert.deepEqual(attempted, [0.25]);
      assert.deepEqual(redone.checkpoint.redrawn, [{ file: set, reason: told?.reason }]);
      assert.ok(redone.findings.includes(told?.reason));
      assert.deepEqual(await fs.readFile(host.video), previous);
    });
  });
});

describe("lip-sync findings", () => {
  /** A line that its measurement failed at one 250 ms frame of lag. */
  const late: IAutoMovieDialogueLipSync = {
    line: "late",
    actor: "ann",
    status: "measured",
    lagFrames: 1,
    lagMilliseconds: 250,
    correlation: 0.9,
    samples: 12,
    unread: 0,
    constant: null,
    verdict: "fail",
  };

  test("publishes a film whose measured line fails, naming the line and its lag", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const message: string = await foundWith(host, [late]);
      assert.match(
        message,
        /lip-sync late: the sound is 250\.0 ms after the picture; at most 45 ms before and 125 ms after are accepted/u,
      );
      const report = await host.readReport();
      assert.equal(report.status, "published");
      assert.equal(report.findings.join("\n"), message);
      assert.equal(
        report.source.sha256,
        host.sha256(await fs.readFile(host.video)),
      );
    });
  });

  test("publishes inconclusive and unmeasured lines and lists both in the report", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await renderVideoImplementation(
        withLipSync(host, [
          {
            line: "unsure",
            actor: "ann",
            status: "measured",
            lagFrames: 0,
            lagMilliseconds: 0,
            correlation: 0.1,
            samples: 12,
            unread: 2,
            constant: null,
            verdict: "inconclusive",
          },
          {
            line: "hum",
            actor: "ann",
            status: "unmeasured",
            reason: "voice-not-staged",
          },
        ]),
        host.run,
      );
      const listed = await host.readReport();
      assert.equal(listed.status, "published");
      assert.deepEqual(listed.findings, []);
      assert.deepEqual(
        listed.sound.lipSync.map((entry: IAutoMovieDialogueLipSync): string =>
          entry.status === "measured" ? entry.verdict : entry.reason,
        ),
        ["inconclusive", "voice-not-staged"],
      );
    });
  });

  async function foundWith(
    host: IRenderDeliveryHost,
    lipSync: IAutoMovieDialogueLipSync[],
  ): Promise<string> {
    const result: IAutoMovieResult<
      AutoMovieHostRender.IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      AutoMovieHostRender.IRenderFailureOutput | null
    > = await renderVideoImplementation(withLipSync(host, lipSync), host.run);
    assert.ok(result.success, "the late line kept the film back");
    assert.equal(result.value.report, host.report);
    return (result.warnings ?? []).map(({ reason }) => reason).join("\n");
  }

  /** The host's own drawing, handing the encoder the mixed sound record a sound list would produce. */
  function withLipSync(
    host: IRenderDeliveryHost,
    lipSync: IAutoMovieDialogueLipSync[],
  ): IRenderDeliveryHost["input"] {
    return {
      ...host.input,
      host: {
        ...host.input.host,
        render: {
          ...host.input.host.render,
          AutoMovieRenderVideo: {
            ...host.input.host.render.AutoMovieRenderVideo,
            renderDrawnVideo: (props) =>
              AutoMovieRenderVideo.renderDrawnVideo({
                ...props,
                streamEncode: {
                  begin: async (args, format) => {
                    const session = await props.streamEncode!.begin(args, format);
                    return {
                      ...session,
                      end: (drawn) =>
                        session.end({ ...drawn, sound: soundRecord(lipSync) }),
                    };
                  },
                },
              }),
          },
        },
      },
    };
  }
});

describe("render delivery", () => {
  /** The published folder's entries, in name order. */
  async function published(host: IRenderDeliveryHost): Promise<string[]> {
    return (await fs.readdir(path.dirname(host.report))).sort(
      (a: string, b: string): number => a.localeCompare(b),
    );
  }

  test("publishes a generic video-only render through the minimal host over an interrupted empty reservation", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await fs.mkdir(host.reservation, { recursive: true });
      const { render, session } = host.input.host;
      const minimal: AutoMovieHostRender.IRenderVideoInputHost = {
        session,
        render: {
          AutoMovieRenderMp4SrgbColour: render.AutoMovieRenderMp4SrgbColour,
          AutoMovieRenderVideo: {
            renderDrawnVideo: render.AutoMovieRenderVideo.renderDrawnVideo,
          },
          AutoMovieRenderDelivery: {
            compareAacProfile: render.AutoMovieRenderDelivery.compareAacProfile,
            compareVideoProfile:
              render.AutoMovieRenderDelivery.compareVideoProfile,
            auditContent: render.AutoMovieRenderDelivery.auditContent,
            orderPresentation: render.AutoMovieRenderDelivery.orderPresentation,
            compareEncodedPresentation:
              render.AutoMovieRenderDelivery.compareEncodedPresentation,
            isBlockingInspectionFinding:
              render.AutoMovieRenderDelivery.isBlockingInspectionFinding,
            isUnresolvedRequiredCoverage:
              render.AutoMovieRenderDelivery.isUnresolvedRequiredCoverage,
            resolveVideoProfile:
              render.AutoMovieRenderDelivery.resolveVideoProfile,
          },
        },
      };
      await renderVideoImplementation(
        { ...host.input, host: minimal },
        host.run,
      );
      const report = await host.readReport();
      // Without declared intent, black the drawn frames also show needs no approval.
      assert.deepEqual(
        [
          report.status,
          report.video,
          report.source.sha256,
          report.delivery.streams.audio,
          report.delivery.expected.sounds,
          report.delivery.findings[0].outcome,
          report.profile,
        ],
        [
          "published",
          "film.mp4",
          host.sha256(host.silent()),
          [],
          [],
          "drawn",
          [],
        ],
      );
      assert.deepEqual(await published(host), [
        "film.mp4",
        "render-report.json",
      ]);
    });
  });

  test("publication findings when Host publishes a limited-range file or publication fails after drawing", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      host.state.encoded = host.silent(false);
      const warning: IAutoMovieVideoEncodingError = {
        domain: "video-encoding",
        kind: "audio",
        severity: "warning",
        path: "sound.cues[0].gain",
        value: 0,
        expected: "An audible cue.",
        reason: "The selected cue is silent.",
        fix: "Raise the cue gain.",
        location: { filmTime: 0.25 },
      };
      const input: AutoMovieHostRender.IRenderVideoInput = {
        ...host.input,
        host: {
          ...host.input.host,
          render: {
            ...host.input.host.render,
            AutoMovieRenderVideo: {
              async renderDrawnVideo(props) {
                const drawn =
                  await host.input.host.render.AutoMovieRenderVideo.renderDrawnVideo(
                    props,
                  );
                return { ...drawn, warnings: [warning] };
              },
            },
          },
        },
      };
      const written = await renderVideoImplementation(input, host.run);
      assert(written.success);
      const [drawn, ...found] = written.warnings ?? [];
      assert.deepEqual(drawn, warning);
      assert.deepEqual(
        found.map(({ severity, path: at, reason }) => [severity, at, reason]),
        [
          [
            "warning",
            "delivery.audit",
            "unsupported-video-profile.color.resolved.kind: expected srgb, observed absent",
          ],
          [
            "warning",
            "delivery.audit",
            "unsupported-video-profile.color.fullRange: expected true, observed false",
          ],
        ],
      );
      const report = await host.readReport();
      assert.deepEqual(
        [report.status, report.source.sha256, report.profile],
        [
          "published",
          host.sha256(host.silent(false)),
          [
            {
              media: "video",
              field: "color.resolved.kind",
              expected: "srgb",
              observed: "absent",
            },
            {
              media: "video",
              field: "color.fullRange",
              expected: "true",
              observed: "false",
            },
          ],
        ],
      );
      assert.deepEqual(await fs.readFile(host.video), host.silent(false));
      const refused = await renderVideoImplementation({
        ...input,
        observe(activity) {
          if (activity.stage === "publish" && activity.type === "requested")
            throw new Error("Publication refused");
        },
      }, host.run);
      assert.ok(!refused.success && refused.value);
      assert.equal(refused.errors[0]!.reason, "Publication refused");
      assert.deepEqual(refused.warnings, written.warnings);
      assert.deepEqual(report.findings, written.warnings?.map(({ reason }) => reason));
      assert.deepEqual(JSON.parse(await fs.readFile(refused.value.report, "utf8")).findings, report.findings);
    });
  });

  for (const fault of ["complete", "omitted", "altered", "repeated", "omitted all"] as const)
    test(`reports every drawn frame once when the writer leaves ${fault} receipts`, async () => {
      await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
        const input: AutoMovieHostRender.IRenderVideoInput = {
          ...host.input,
          host: {
            ...host.input.host,
            render: {
              ...host.input.host.render,
              AutoMovieRenderVideo: {
                renderDrawnVideo: (props) =>
                  AutoMovieRenderVideo.renderDrawnVideo({
                    ...props,
                    frameWritten(receipt) {
                      if (fault === "complete") props.frameWritten?.(receipt);
                      else if (fault === "omitted all") return;
                      else if (fault === "repeated") {
                        props.frameWritten?.(receipt);
                        props.frameWritten?.(receipt);
                      } else if (receipt.index !== 1)
                        props.frameWritten?.(receipt);
                      else if (fault === "altered")
                        props.frameWritten?.({ ...receipt, hash: "stale" });
                    },
                  }),
              },
            },
          },
        };
        const result = await renderVideoImplementation(input, host.run);
        assert.ok(result.success);
        // Each 2 by 2 white frame is hashed as its size and its RGB bytes.
        const hash: string =
          "sha256:" +
          host.sha256(
            Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, ...Array(12).fill(255)]),
          );
        assert.deepEqual(
          (await host.readReport()).frames,
          [0, 1, 2, 3].map((index) => ({ index, seconds: index / 4, hash })),
        );
      });
    });

  test("publishes a film that is drawn to its end with what it lacks, and keeps the former one when nothing was drawn", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const lack: IAutoMovieVideoEncodingError = {
        domain: "video-encoding",
        kind: "audio",
        severity: "error",
        path: "sound.lines[0]",
        value: "hello",
        expected: "A line that can be heard.",
        reason: "The recording of the line is missing.",
        fix: "Record the line.",
      };
      let isDrawn: boolean = true;
      const input: AutoMovieHostRender.IRenderVideoInput = {
        ...host.input,
        host: {
          ...host.input.host,
          render: {
            ...host.input.host.render,
            AutoMovieRenderVideo: {
              async renderDrawnVideo(props) {
                const drawn =
                  await host.input.host.render.AutoMovieRenderVideo.renderDrawnVideo(
                    props,
                  );
                return {
                  success: false,
                  value: isDrawn ? drawn.value : null,
                  errors: [lack],
                };
              },
            },
          },
        },
      };
      const written = await renderVideoImplementation(input, host.run);
      assert.ok(written.success);
      assert.deepEqual(written.warnings, [lack]);
      const report = await host.readReport();
      assert.deepEqual(
        [report.status, report.video, report.findings],
        ["published", "film.mp4", [lack.reason]],
      );
      assert.deepEqual(await fs.readFile(host.video), host.silent());

      isDrawn = false;
      host.state.encoded = host.silent(false);
      const failed = await renderVideoImplementation(input, host.run);
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.ok(!failed.success);
      assert.deepEqual(failed.errors, [lack]);
      assert.equal(failed.value?.report, failedReport);
      assert.equal((await host.readReport()).status, "published");
      assert.equal(
        JSON.parse(await fs.readFile(failedReport, "utf8")).status,
        "failed",
      );
      assert.deepEqual(await fs.readFile(host.video), host.silent());
    });
  });

  test("publishes a film with the scene and the decoded finding of one frame, and removes a cut that an older version kept back", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      await fs.writeFile(
        path.join(path.dirname(host.video), "film.blocked.mp4"),
        "older cut",
      );
      host.state.intent = {};
      host.state.sceneError = true;
      host.state.encoded = host.silent(true, [1, 1]);
      const found: string = await host.found();
      assert.match(found, /SCENE_FIXTURE at frame 1 \(0\.25 s\)/u);
      assert.match(found, /black at frame 1 \(0\.25 s\)/u);
      const report = await host.readReport();
      assert.deepEqual(
        [
          report.status,
          report.video,
          report.source.sha256,
          report.diagnostics.episodes[0].first.time.outputFrame,
          report.delivery.findings[0].firstOutputFrame,
        ],
        [
          "published",
          "film.mp4",
          host.sha256(host.silent(true, [1, 1])),
          1,
          1,
        ],
      );
      assert.deepEqual(await fs.readFile(host.video), host.silent(true, [1, 1]));
      assert.deepEqual(await published(host), [
        "film.mp4",
        "render-report.json",
      ]);
    });
  });

  test("publishes a film whose audit cannot finish, with its reason and what the drawing found", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.sceneError = true;
      const { render } = host.input.host;
      const written = await renderVideoImplementation(
        {
          ...host.input,
          host: {
            ...host.input.host,
            render: {
              ...render,
              AutoMovieRenderDelivery: {
                auditContent: (): never => {
                  throw new Error("no measurement");
                },
                compareAacProfile:
                  render.AutoMovieRenderDelivery.compareAacProfile,
                compareVideoProfile:
                  render.AutoMovieRenderDelivery.compareVideoProfile,
                orderPresentation:
                  render.AutoMovieRenderDelivery.orderPresentation,
                compareEncodedPresentation:
                  render.AutoMovieRenderDelivery.compareEncodedPresentation,
                resolveVideoProfile:
                  render.AutoMovieRenderDelivery.resolveVideoProfile,
                isBlockingInspectionFinding:
                  render.AutoMovieRenderDelivery.isBlockingInspectionFinding,
                isUnresolvedRequiredCoverage:
                  render.AutoMovieRenderDelivery.isUnresolvedRequiredCoverage,
              },
            },
          },
        },
        host.run,
      );
      assert.ok(written.success);
      const report = await host.readReport();
      assert.equal(report.status, "published");
      assert.equal(report.findings[0], "unfinished-audit: no measurement");
      assert.match(report.findings[1], /SCENE_FIXTURE at frame 1 \(0\.25 s\)/u);
      assert.deepEqual(await fs.readFile(host.video), host.silent());
    });
  });

  test("tells black frames that the drawn film has until its delivery intent declares the interval", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const silent = await host.render();
      assert.deepEqual([silent.success, silent.warnings], [true, undefined]);
      host.state.intent = {};
      assert.match(
        await host.found(),
        /drawn black at frame 1 \(0\.25 s\) to 1 s: the drawn film has it; when it is meant, add \{ detector: "black", .* to delivery\.allowances/u,
      );
      assert.equal((await host.readReport()).status, "published");
      host.state.intent = {
        allowances: [
          {
            detector: "black",
            start: { ticks: 1, timeBase: [1, 4] },
            end: { ticks: 1, timeBase: [1, 1] },
          },
        ],
      };
      const declared = await host.render();
      assert.deepEqual([declared.success, declared.warnings], [true, undefined]);
      assert.deepEqual((await host.readReport()).findings, []);
    });
  });

  test("tells black that the encoding added, also where an allowance covers it", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.intent = {
        allowances: [
          {
            detector: "black",
            start: { ticks: 0, timeBase: [1, 1] },
            end: { ticks: 1, timeBase: [1, 1] },
          },
        ],
      };
      const written = await renderVideoImplementation(
        host.input,
        addBlackByEncoding(host),
      );
      assert.equal(written.success, true);
      assert.match(
        JSON.stringify(written.warnings),
        /unexpected black at frame 1 \(0\.25 s\) to 1 s: the encoding added it, the drawn film does not have it/u,
      );
      assert.equal((await host.readReport()).status, "published");
    });
  });

  test("encodes, names and audits a declared delivery by its own profile", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const run: AutoMovieHostFfmpeg.IRun = addBlackByEncoding(host);
      const web: AutoMovieHostRender.IDeliveryProfile = {
        name: "web",
        suffix: ".web.mp4",
        folder: "web",
        background: "scene",
        encoding: { ...DELIVERY_PROFILES.film.encoding, crf: 28 },
        checks: ["frozen"],
      };
      const written = await renderVideoImplementation(
        { ...host.input, delivery: web },
        run,
      );
      assert.equal(written.success, true);
      const report = await host.readReport();
      assert.deepEqual(
        [
          report.status,
          report.output,
          report.video,
          report.args[report.args.indexOf("-crf") + 1],
          report.delivery.findings[0].detector,
          report.delivery.findings[0].blocking,
        ],
        ["published", "film.web.mp4", "film.web.mp4", "28", "black", true],
      );
      assert.deepEqual(await published(host), [
        "film.web.mp4",
        "render-report.json",
      ]);

      assert.deepEqual(report.findings, []);
      const checked = await renderVideoImplementation(
        { ...host.input, delivery: { ...web, checks: ["black"] } },
        run,
      );
      assert.ok(checked.success);
      assert.match(
        (checked.warnings ?? []).map(({ reason }) => reason).join("\n"),
        /^unexpected black/u,
      );
      assert.deepEqual(await published(host), [
        "film.web.mp4",
        "render-report.json",
      ]);
    });
  });

  test("publishes permitted thigh and hand contact without a finding, and a confirmed torso penetration with one", async (): Promise<void> => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const contacts = [
        ["thigh-bench", ["actor/thigh", "bench/seat"], -0.01, -0.015],
        ["hand-carton", ["actor/hand", "carton/handle"], -0.005, -0.01],
      ] as const;
      host.state.sceneFindings = contacts.map(
        ([
          key,
          paths,
          value,
          limit,
        ]): IAutoMovieInspectionDiagnostics.IFinding => ({
          check: "collision",
          key,
          paths,
          code: "permitted-contact",
          category: "warning",
          confidence: "confirmed",
          message: "Contact within its measured allowance.",
          witness: {
            measurements: [{ name: "separation", value, unit: "m", limit }],
          },
        }),
      );
      await host.render();
      const accepted = await host.readReport();
      assert.equal(accepted.status, "published");
      assert.equal(accepted.diagnostics.hasBlockingFinding, false);
      const observations: readonly IAutoMovieInspectionDiagnostics.IEpisode[] =
        accepted.diagnostics.episodes;
      assert.deepEqual(
        observations
          .map(({ worst: { finding } }) => [
            finding.key,
            finding.category,
            finding.confidence,
          ])
          .sort(),
        [
          ["hand-carton", "warning", "confirmed"],
          ["thigh-bench", "warning", "confirmed"],
        ],
      );
      assert.deepEqual(await published(host), [
        "film.mp4",
        "render-report.json",
      ]);
      assert.deepEqual(accepted.findings, []);

      host.state.sceneFindings = [
        {
          check: "collision",
          key: "torso-torso",
          paths: ["actor/torso", "partner/torso"],
          code: "scene-penetration",
          category: "error",
          confidence: "confirmed",
          message: "Measured torso penetration exceeds the allowed depth.",
          witness: {
            measurements: [
              { name: "separation", value: -0.06, unit: "m", limit: -0.001 },
            ],
          },
        },
      ];
      host.state.encoded = host.silent(true, [1, 1]);
      assert.match(
        await host.found(),
        /scene-penetration at frame 1 \(0\.25 s\)/u,
      );
      const penetrating = await host.readReport();
      assert.equal(penetrating.status, "published");
      assert.equal(penetrating.diagnostics.hasBlockingFinding, true);
      assert.deepEqual(await fs.readFile(host.video), host.state.encoded);
    });
  });

  test("resolves the soundtrack, allows authored silence and counts samples past the container end as padding", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      const start = { ticks: 1, timeBase: [1, 4] as const };
      const end = { ticks: 1, timeBase: [1, 1] as const };
      host.state.intent = {
        audio: { path: "sound/accompaniment.wav", required: true },
        allowances: [
          { detector: "black", start, end },
          { detector: "silence", start, end },
        ],
      };
      host.state.includeAudio = true;
      // A 750 ms edit presents 36,000 of the 48,000 samples a one-second film needs.
      host.state.encoded = host.soundtrack(750);
      assert.match(
        await host.found(),
        /audio: The decoded stream does not cover the commissioned presentation/u,
      );
      assert.equal(
        (await host.readReport()).delivery.streams.audio[0].end.ticks,
        36_000,
      );
      assert.deepEqual(await fs.readFile(host.video), host.soundtrack(750));

      host.state.encoded = host.soundtrack(1000);
      await host.render();
      const approved = await host.readReport();
      assert.equal(
        host.state.soundtrack,
        path.join(host.input.root, "sound", "accompaniment.wav"),
      );
      assert.deepEqual(
        [
          approved.status,
          approved.delivery.findings[1].outcome,
          approved.delivery.findings[1].firstOutputFrame,
          approved.delivery.streams.audio[0].end.ticks,
          approved.delivery.streams.audio[0].trailingPadding,
        ],
        ["published", "intentional", undefined, 48_000, 24_000],
      );
    });
  });

  test("decodes a soundtrack only when its delivered track has a silence to compare with it", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.intent = { audio: { path: "sound/accompaniment.wav", required: true } };
      host.state.includeAudio = true;
      host.state.encoded = host.soundtrack(1000);
      for (const [samples, decoded] of [[72_000, 0], [12_000, 1]] as const) {
        host.state.soundSamples = samples;
        host.state.sourcesDecoded = 0;
        await host.render();
        const { delivery } = await host.readReport();
        assert.equal(host.state.sourcesDecoded, decoded);
        assert.equal(delivery.streams.audio[0].success, true);
        assert.equal(delivery.reference.audio[0].success, decoded === 1);
      }
    });
  });

  test("publishes a film without its required audio stream, and tells that the stream is absent", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      host.state.intent = { audio: { path: null, required: true } };
      host.state.encoded = host.silent(true, [1, 1]);
      assert.match(await host.found(), /commissioned stream is absent/u);
      assert.deepEqual(await fs.readFile(host.video), host.state.encoded);
    });
  });

  test("reports an encode refusal with its phase, no source or cut, and the scene inspection drawn before it", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      host.state.refuseEncode = true;
      host.state.sceneError = true;
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.ok((await host.rejected()).includes(failedReport));
      assert.equal((await host.readReport()).status, "published");
      const failed = JSON.parse(await fs.readFile(failedReport, "utf8"));
      assert.deepEqual(
        [failed.status, failed.video, failed.failure.phase, failed.source],
        ["failed", null, "encode", null],
      );
      assert.deepEqual(
        [
          failed.frames.length,
          failed.diagnostics.hasBlockingFinding,
          failed.diagnostics.episodes[0].first.time.outputFrame,
        ],
        [4, true, 1],
      );
      assert.deepEqual(await fs.readFile(host.video), host.silent());
      assert.equal(host.state.sessionsClosed, 2);
      assert.deepEqual(await published(host), [
        "film.mp4",
        "render-report.failed.json",
        "render-report.json",
      ]);
    });
  });

  for (const mode of ["encoder slow", "reference slow", "reference failed", "encoder failed", "both failed", "abort", "abort after writes"] as const)
    test(`publication findings and ownership of each streamed raster through its hash with ${mode}`, async () => {
      await withHost(async (host) => {
        const stopped = mode === "encoder failed" || mode === "both failed" || mode.startsWith("abort");
        if (stopped) assert.ok((await host.render()).success);
        const previous = stopped ? await fs.readFile(host.report) : null;
        const controller = new AbortController();
        const slot = createFrameBufferSlot();
        const count = mode === "encoder slow" ? 4 : 8;
        const frames = Array.from({ length: count }, (_, index) =>
          Buffer.from(Array.from({ length: 16 }, (_, byte) => 16 * index + byte)));
        const drawn: ArrayBufferLike[] = [];
        const released: number[] = [];
        const active = new Set<ArrayBufferLike>();
        const received: Record<"encoder" | "reference", Buffer[]> = { encoder: [], reference: [] };
        let peak = 0;
        let peakBytes = 0;
        const run: AutoMovieHostFfmpeg.IRun = async (binary, args, accept, output) => {
          if (output?.stdin === undefined) return host.run(binary, args, accept, output);
          const sink = args.includes("-xerror") ? "reference" : "encoder";
          const reads = received[sink];
          for await (const bytes of output.stdin) {
            const index = reads.length;
            if (mode === sink + " slow" || mode === sink + " failed") {
              await setImmediate();
              const other = sink === "encoder" ? "reference" : "encoder";
              assert.equal(received[other].length, index + 1);
            }
            reads.push(Buffer.from(bytes));
            if (mode === "both failed" && index === (sink === "reference" ? 1 : 2))
              throw new Error(sink + " failed");
            if (index === 1 && mode === sink + " failed") throw new Error(mode);
            if (index === 1 && mode === "abort" && sink === "encoder")
              controller.abort(new Error("cancel transfer"));
            output.signal!.throwIfAborted();
          }
          return host.run(binary, args, accept, { ...output, stdin: undefined });
        };
        const result = await renderVideoImplementation({
          ...host.input,
          signal: controller.signal,
          observe(activity) {
            if (mode === "abort after writes" && activity.stage === "write-frame" &&
                activity.type === "acknowledged" && activity.frame === 1)
              controller.abort(new Error("cancel transfer"));
          },
          host: {
            ...host.input.host,
            async session(props) {
              const session = await host.input.host.session(props);
              return {
                ...session,
                subject: { ...session.subject, durationSeconds: count / 4 },
                async frame(seconds) {
                  const frame = slot.acquire(16);
                  assert.ok(!active.has(frame.buffer));
                  active.add(frame.buffer);
                  drawn.push(frame.buffer);
                  peak = Math.max(peak, active.size);
                  peakBytes = Math.max(peakBytes, [...active].reduce((sum, buffer) => sum + buffer.byteLength, 0));
                  frame.set(frames[seconds * 4]!);
                  return [{
                    pass: "beauty",
                    picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(frame.buffer) },
                  }];
                },
              };
            },
          },
        }, run, {
          ...slot,
          release(bytes) {
            assert.ok(active.delete(bytes.buffer));
            released.push(drawn.lastIndexOf(bytes.buffer));
            // An early return corrupts any reader still using this raster, including the hash.
            bytes.fill(255);
            slot.release(bytes);
          },
        });
        const failed = mode === "reference failed" || mode === "both failed";
        const completed = mode === "both failed" ? 2 : stopped ? 1 : count;
        const receipts = frames.slice(0, completed).map((frame, index) => ({
          index, seconds: index / 4,
          hash: "sha256:" + host.sha256(Buffer.from([
            0, 0, 0, 2, 0, 0, 0, 2, ...frame.filter((_, byte) => byte % 4 !== 3),
          ])),
        }));
        assert.deepEqual(released, receipts.map(({ index }) => index).filter((i) => !failed || i !== 1));
        // Two draws ahead, one in both pipes, plus the failed raster that never returns.
        const limit = failed ? 4 : 3;
        assert.ok(peak <= limit && peakBytes <= 16 * limit);
        assert.ok(new Set(drawn).size <= limit);
        assert.equal(host.state.sessionsClosed, stopped ? 2 : 1);
        assert.deepEqual(received.encoder, frames.slice(0, stopped ? completed + 1 : count));
        assert.deepEqual(received.reference, frames.slice(0, stopped || failed ? 2 : count));
        assert.ok(result.value);
        const report = JSON.parse(await fs.readFile(result.value.report, "utf8"));
        assert.deepEqual(report.frames, receipts);
        if (stopped) {
          assert.ok(!result.success);
          assert.match(result.errors[0]!.reason, mode.startsWith("abort") ? /cancel transfer/u : /encoder failed/u);
          if (failed) {
            assert.deepEqual(result.warnings?.map(({ path, reason }) => [path, reason]), [["reference.video", "reference failed"]]);
            assert.deepEqual(report.findings, ["reference failed"]);
          }
          assert.equal(report.status, "failed");
          assert.deepEqual(await fs.readFile(host.report), previous);
          assert.deepEqual(await fs.readFile(host.video), host.silent());
          assert.equal(drawn.length, completed + 3);
        } else {
          assert.ok(result.success);
          assert.equal(report.status, "published");
          assert.deepEqual(await fs.readFile(result.value.video), host.silent());
          const warnings = result.warnings ?? [];
          assert.deepEqual(warnings.filter(({ path }) => path === "reference.video")
            .map(({ severity, reason }) => [severity, reason]), failed ? [["warning", mode]] : []);
          assert.deepEqual(report.findings, warnings.map(({ reason }) => reason));
        }
      });
    });

  test("rejects a same-length replacement during decode and keeps the earlier film and report", async () => {
    await withHost(async (host) => {
      await host.render();
      const prior = await fs.readFile(host.video);
      const report = await fs.readFile(host.report);
      let changes = 0;
      const result = await renderVideoImplementation(host.input, async (binary, args, accept, output) => {
        const input = args[args.indexOf("-i") + 1];
        if (args.includes("-xerror") && input?.endsWith(".mp4") && changes === 0) {
          ++changes;
          await replaceMovie(input);
        }
        return host.run(binary, args, accept, output);
      });
      assert.equal(changes, 1);
      assert.equal(result.success, false);
      assert.match(result.errors[0]!.reason, /film\.mp4 changed since staging/u);
      assert.deepEqual(await fs.readFile(host.video), prior);
      assert.deepEqual(await fs.readFile(host.report), report);
    });
  });

  test("publishes the original film when the independent detector refuses initialization", async () => {
    await withHost(async (host) => {
      let refused = 0;
      const result = await renderVideoImplementation(host.input, async (binary, args, accept, output) => {
        if (output?.stdin && args.includes("-xerror")) {
          ++refused;
          throw new Error("Detector initialization failed (-34)");
        }
        return host.run(binary, args, accept, output);
      });
      assert.equal(refused, 1);
      assert.ok(result.success);
      assert.deepEqual(await fs.readFile(result.value.video), host.silent());
      assert.deepEqual(result.warnings?.filter(({ path }) => path === "reference.video")
        .map(({ reason }) => reason), ["Detector initialization failed (-34)"]);
      const report = await host.readReport();
      assert.equal(report.status, "published");
      assert.ok(report.findings.includes("Detector initialization failed (-34)"));
    });
  });

  test("streams every opaque frame's bytes to the encoder and the reference decoder", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      // Four frames of 2 by 2 RGBA pixels, to each of the two processes.
      assert.deepEqual(host.state.streamed, [4 * 2 * 2 * 4, 4 * 2 * 2 * 4]);
    });
  });

  test("reports an encoder that ends after three frames and keeps the film", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      host.state.encoderEndsAfter = 3;
      const failedReport: string = path.join(
        path.dirname(host.report),
        "render-report.failed.json",
      );
      assert.match(await host.rejected(), /Fixture encoder ended early/u);
      assert.equal((await host.readReport()).status, "published");
      const failed = JSON.parse(await fs.readFile(failedReport, "utf8"));
      assert.equal(failed.status, "failed");
      assert.ok(failed.frames.length < 4);
      assert.deepEqual(await fs.readFile(host.video), host.silent());
      assert.equal(host.state.sessionsClosed, 2);
    });
  });

  test("closes the session of a subject whose name cannot be a folder", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const { out: _out, ...input } = host.input;
      const result = await renderVideoImplementation(
        {
          ...input,
          host: {
            ...input.host,
            async session(props) {
              const session = await input.host.session(props);
              return { ...session, subject: { ...session.subject, name: "a:b" } };
            },
          },
        },
        host.run,
      );
      assert(!result.success);
      assert.match(result.errors[0]!.reason, /"a:b" cannot name a folder/u);
      assert.equal(result.value, null);
      assert.equal(host.state.sessionsClosed, 1);
    });
  });

  test("leaves both published files alone while another render holds a live reservation", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      const report: Buffer = await fs.readFile(host.report);
      await fs.mkdir(host.reservation);
      await fs.writeFile(
        path.join(host.reservation, `owner-${process.pid}-.render-live`),
        "",
      );
      host.state.encoded = "never published";
      assert.match(await host.rejected(), /Another render has reserved/u);
      assert.deepEqual(
        [await fs.readFile(host.video), await fs.readFile(host.report)],
        [host.silent(), report],
      );
    });
  });

  test("restores the previous film when the report cannot be installed", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      await host.render();
      // A directory in the report's place refuses the report's rename.
      await fs.rm(host.report);
      await fs.mkdir(path.join(host.report, "occupied"), { recursive: true });
      host.state.encoded = "never published";
      assert.match(await host.rejected(), /could not publish/u);
      assert.deepEqual(await fs.readFile(host.video), host.silent());
      assert.deepEqual(await published(host), [
        "film.mp4",
        "render-report.json",
      ]);
    });
  });
});

describe("control channels", () => {
  /** Four 2 by 2 frames at 4 fps, sRGB-tagged in the given range. */
  function header(fullRange: boolean): Buffer {
    return writeDeliveryMp4Header({
      movieTimescale: 4,
      video: {
        timescale: 4,
        frames: 4,
        delta: 1,
        movieDuration: 4,
        width: 2,
        height: 2,
        colour: { primaries: 1, transfer: 13, matrix: 1, fullRange },
      },
    });
  }

  /** A render of depth and mask guides whose encoder writes `state.encoded`. */
  async function withChannels(
    run: (fixture: {
      root: string;
      state: {
        encoded: Buffer;
        requests: [
          IAutoMovieDrawCall["inspectionDiagnostics"],
          string | undefined,
        ][];
      };
      render: (
        out?: string,
      ) => Promise<
        IAutoMovieResult<
          AutoMovieHostRender.IRenderVideoResult,
          IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
          AutoMovieHostRender.IRenderFailureOutput | null
        >
      >;
    }) => Promise<void>,
  ): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-controls-"),
    );
    const state = {
      encoded: header(true),
      requests: [] as [
        IAutoMovieDrawCall["inspectionDiagnostics"],
        string | undefined,
      ][],
    };
    // A symmetric lens at the world origin.
    const camera: IAutoMovieDrawnFilmCameras.ISource = {
      entry: null,
      shot: null,
      time: 0,
      projection: {
        width: 2,
        height: 2,
        worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        viewToClip: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.02, -1, 0, 0, -2.02, 0],
        layers: 1,
      },
    };
    const host: AutoMovieHostRender.IRenderVideoInputHost = {
      render: {
        AutoMovieRenderVideo,
        createAutoMovieLoudnessMeter: AutoMovieCompiler.statelessFilm().createLoudnessMeter,
        AutoMovieRenderMp4SrgbColour,
        AutoMovieRenderDelivery,
      },
      session: async () => ({
        backend: "fixture",
        subject: {
          name: "test",
          durationSeconds: 1,
          fps: 4,
          width: 2,
          height: 2,
          views: [],
          marks: [],
          drawables: [],
        },
        frame: async (
          _seconds: number,
          passes: readonly string[],
          inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
          _background?: IAutoMovieDrawCall["background"],
          diagnosticPass?: string,
        ): Promise<IAutoMovieDrawnPass[]> => {
          state.requests.push([inspectionDiagnostics, diagnosticPass]);
          return passes.map(
            (
              pass: string,
              slot: number,
            ): IAutoMovieDrawnPass => ({
              pass,
              picture: {
                width: 2,
                height: 2,
                pixels: new Uint8ClampedArray(16).fill(255 - slot * 60),
              },
              ...(pass === "mask" ? { semanticMask: null } : {}),
              ...(pass === "beauty"
                ? { filmCameras: { shown: camera, layers: [{ ...camera, weight: 1 }] } }
                : {}),
            }),
          );
        },
        // No --flow, so no forward flow is measured.
        flow: async (): Promise<never> => {
          throw new Error("measured flow without --flow");
        },
        close: async (): Promise<void> => {},
      }),
    };
    const encode: AutoMovieHostFfmpeg.IRun = async (
      _binary,
      args,
      _accept,
      output,
    ) => {
      await readFrames(output);
      if (!args.includes("-xerror")) {
        await fs.writeFile(args.at(-1)!, state.encoded);
        return "";
      }
      // Four quarter-second frames with no black interval.
      const log: string = [
        "Input #0, mov, from 'fixture.mp4':",
        "  Stream #0:0[0x1](und): Video: h264 (High)",
        "Stream mapping:",
        "[Parsed_showinfo_0 @ abc] config in time_base: 1/1000, frame_rate: 4/1",
        ...[0, 250, 500, 750].map(
          (pts: number, index: number): string =>
            `[Parsed_showinfo_0 @ abc] n: ${index} pts: ${pts} pts_time:${pts / 1000} duration: 250 duration_time:0.25 fmt:yuv420p`,
        ),
      ].join("\n");
      output?.stderr?.(log);
      return log;
    };
    try {
      await run({
        root,
        state,
        render: (out?: string) =>
          renderVideoImplementation(
            {
              host,
              subject: null,
              root,
              ...(out === undefined ? {} : { out }),
              props: null,
              ffmpeg: "fixture-ffmpeg",
              passes: ["depth", "mask"],
            },
            encode,
          ),
      });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  async function readFolder(folder: string): Promise<Map<string, Buffer>> {
    const names: string[] = (await fs.readdir(folder)).sort();
    return new Map(
      await Promise.all(
        names.map(
          async (name: string): Promise<[string, Buffer]> => [
            name,
            await fs.readFile(path.join(folder, name)),
          ],
        ),
      ),
    );
  }

  const sha256 = (bytes: Buffer): string =>
    createHash("sha256").update(bytes).digest("hex");

  test("publishes every guide's frames under out/controls with a record bound to the published film", async () => {
    await withChannels(async ({ root, state, render }) => {
      const out: string = path.join(root, "out");
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await render("out");
      assert.equal(result.success, true);
      const written: AutoMovieHostRender.IRenderVideoResult = result.value;
      assert.deepEqual(state.requests, Array(4).fill(["delivery", "beauty"]));
      assert.equal(written.controls, path.join(out, "controls"));
      const report = JSON.parse(
        await fs.readFile(path.join(out, "render-report.json"), "utf8"),
      );
      const controls: Map<string, Buffer> = await readFolder(
        path.join(out, "controls"),
      );
      assert.deepEqual(
        [...controls.keys()],
        [
          ...[0, 1, 2, 3].flatMap((index: number): string[] => [
            `frame_${index}.depth.png`,
            `frame_${index}.mask.png`,
          ]),
          "record.json",
        ].sort(),
      );
      const record: IAutoMovieControlRecord = JSON.parse(
        controls.get("record.json")!.toString("utf8"),
      );
      const film: string = sha256(
        await fs.readFile(path.join(out, "film.mp4")),
      );
      assert.deepEqual([record.filmSha256, report.source.sha256], [film, film]);
      assert.deepEqual(
        record.channels.map(
          (channel: IAutoMovieControlRecord.IChannel): string => channel.pass,
        ),
        ["depth", "mask"],
      );
      for (const channel of record.channels)
        for (const frame of channel.frames)
          assert.equal(
            frame.sha256,
            sha256(
              controls.get(`frame_${frame.index}.${channel.pass}.png`)!,
            ),
          );
      assert.deepEqual(
        record.cameras.map(({ index, seconds, guide, film: layers }) => [
          index,
          seconds,
          guide.camera.fx,
          guide.camera.cx,
          layers.length,
        ]),
        [0, 1, 2, 3].map((index: number): number[] => [index, index / 4, 1, 1, 1]),
      );
      assert.deepEqual(record.clock, {
        frameRate: [4, 1],
        frameCount: 4,
        width: 2,
        height: 2,
      });
    });
  });

  test("publishes the guides beside the default film folder without --out", async () => {
    await withChannels(async ({ root, render }) => {
      await render();
      const folder: string = path.join(
        root,
        "media",
        "automovie",
        "test",
        "videos",
        "controls",
      );
      assert.ok((await readFolder(folder)).has("record.json"));
    });
  });

  test("replaces the former film and guides together, with what the audits find in the new ones", async () => {
    await withChannels(async ({ root, state, render }) => {
      const out: string = path.join(root, "out");
      await render("out");
      state.encoded = header(false);
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await render("out");
      assert.ok(result.success);
      assert.match(
        (result.warnings ?? []).map(({ reason }) => reason).join("\n"),
        /unsupported-video-profile\.color/u,
      );
      const report = JSON.parse(
        await fs.readFile(path.join(out, "render-report.json"), "utf8"),
      );
      const film: Buffer = await fs.readFile(path.join(out, "film.mp4"));
      assert.deepEqual(film, header(false));
      const record: IAutoMovieControlRecord = JSON.parse(
        await fs.readFile(path.join(out, "controls", "record.json"), "utf8"),
      );
      assert.deepEqual(
        [report.status, report.source.sha256, record.filmSha256],
        ["published", sha256(film), sha256(film)],
      );
    });
  });
});

describe("transparent layer", () => {
  /** One box: its 32-bit size, its type and its payload. */
  function box(type: string, ...payload: Buffer[]): Buffer {
    const body: Buffer = Buffer.concat(payload);
    const header: Buffer = Buffer.alloc(8);
    header.writeUInt32BE(8 + body.length, 0);
    header.write(type, 4, "latin1");
    return Buffer.concat([header, body]);
  }

  /** 32-bit big-endian words. */
  function words(...values: number[]): Buffer {
    const out: Buffer = Buffer.alloc(values.length * 4);
    values.forEach((value: number, index: number): void => {
      out.writeUInt32BE(value, index * 4);
    });
    return out;
  }

  /** A minimal QuickTime file of one `vide` track whose samples are `frames`, in one chunk after the movie box. */
  function writeMov(frames: Buffer[]): Buffer {
    const movie = (offset: number): Buffer =>
      box(
        "moov",
        writeMp4Movie(
          4,
          writeMp4Track({
            handler: "vide",
            timescale: 4,
            times: [[frames.length, 1]],
            table: [
              box(
                "stsz",
                words(
                  0,
                  0,
                  frames.length,
                  ...frames.map((frame: Buffer): number => frame.length),
                ),
              ),
              box("stsc", words(0, 1, 1, frames.length, 1)),
              box("stco", words(0, 1, offset)),
            ],
          }),
        ),
      );
    return Buffer.concat([movie(movie(0).length + 8), box("mdat", ...frames)]);
  }

  /**
   * A transparent render of a film that requires a soundtrack. The wrapper
   * stores the streamed PNG frames as samples, appending a byte to the second one
   * when `state.corrupt` is set.
   */
  async function withLayer(
    run: (fixture: {
      folder: string;
      state: {
        corrupt: boolean;
        replaceOnDecode: boolean;
        backgrounds: (IAutoMovieDrawCall["background"] | undefined)[];
      };
      render: () => Promise<
        IAutoMovieResult<
          AutoMovieHostRender.IRenderVideoResult,
          IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
          AutoMovieHostRender.IRenderFailureOutput | null
        >
      >;
    }) => Promise<void>,
  ): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-alpha-"),
    );
    const state = {
      corrupt: false,
      replaceOnDecode: false,
      backgrounds: [] as (IAutoMovieDrawCall["background"] | undefined)[],
    };
    const input: AutoMovieHostRender.IRenderVideoInput = {
      host: {
        render: {
          AutoMovieRenderVideo,
          createAutoMovieLoudnessMeter: AutoMovieCompiler.statelessFilm().createLoudnessMeter,
          AutoMovieRenderMp4SrgbColour,
          AutoMovieRenderDelivery,
        },
        session: async () => ({
          backend: "fixture",
          subject: {
            name: "test",
            durationSeconds: 1,
            fps: 4,
            width: 2,
            height: 2,
            views: [],
            marks: [],
            drawables: [],
            delivery: { audio: { path: null, required: true } },
          },
          frame: async (
            seconds: number,
            passes: readonly string[],
            _diagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
            background?: IAutoMovieDrawCall["background"],
          ): Promise<IAutoMovieDrawnPass[]> => {
            state.backgrounds.push(background);
            // A sign's two opaque pixels over two transparent ones.
            const pixels = Uint8ClampedArray.from([
              200,
              40 * seconds,
              20,
              255,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              30,
              60,
              90,
              255,
            ]);
            return passes.map(
              (pass: string): IAutoMovieDrawnPass => ({
                pass,
                picture: { width: 2, height: 2, pixels },
              }),
            );
          },
          // No --flow, so no forward flow is measured.
          flow: async (): Promise<never> => {
            throw new Error("measured flow without --flow");
          },
          close: async (): Promise<void> => {},
        }),
      },
      subject: null,
      root,
      props: null,
      ffmpeg: "fixture-ffmpeg",
      background: "transparent",
    };
    const wrap: AutoMovieHostFfmpeg.IRun = async (
      _binary,
      args,
      _accept,
      output,
    ) => {
      const frames: Buffer[] = await readFrames(output);
      // The decoders read the video log; the layer has no audio stream to decode.
      if (args.includes("-xerror")) {
        const file = args[args.indexOf("-i") + 1];
        if (state.replaceOnDecode && file?.endsWith(".mov")) {
          state.replaceOnDecode = false;
          await replaceMovie(file);
        }
        const log: string = args.includes("0:v:0")
          ? [
              "Input #0, mov, from 'fixture.mov':",
              "  Stream #0:0[0x1](und): Video: png",
              "Stream mapping:",
              "[Parsed_showinfo_0 @ abc] config in time_base: 1/1000, frame_rate: 4/1",
              ...[0, 250, 500, 750].map(
                (pts: number, index: number): string =>
                  `[Parsed_showinfo_0 @ abc] n: ${index} pts: ${pts} pts_time:${pts / 1000} duration: 250 duration_time:0.25 fmt:rgba`,
              ),
            ].join("\n")
          : "";
        output?.stderr?.(log);
        return log;
      }
      if (state.corrupt)
        frames[1] = Buffer.concat([frames[1]!, Buffer.from([0])]);
      await fs.writeFile(args.at(-1)!, writeMov(frames));
      return "";
    };
    try {
      await run({
        folder: path.join(root, "media", "automovie", "test"),
        state,
        render: () => renderVideoImplementation(input, wrap),
      });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  const sha256 = (bytes: Buffer): string =>
    createHash("sha256").update(bytes).digest("hex");

  test("rejects a same-length transparent movie replacement after the shared alpha digest", async () => {
    await withLayer(async ({ state, render }) => {
      state.replaceOnDecode = true;
      const result = await render();
      assert.equal(state.replaceOnDecode, false);
      assert.equal(result.success, false);
      assert.match(result.errors[0]!.reason, /film\.mov changed since staging/u);
    });
  });

  test("publishes a straight-alpha film.mov of the copied frames in its own folder without audio", async () => {
    await withLayer(async ({ folder, state, render }) => {
      const layer: string = path.join(folder, "transparent");
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await render();
      assert.equal(result.success, true);
      const written: AutoMovieHostRender.IRenderVideoResult = result.value;
      const report = JSON.parse(
        await fs.readFile(path.join(layer, "render-report.json"), "utf8"),
      );
      const film: Buffer = await fs.readFile(path.join(layer, "film.mov"));
      assert.deepEqual(
        [
          written.video,
          report.status,
          report.video,
          report.layer,
          report.source.sha256,
          report.profile,
        ],
        [
          path.join(layer, "film.mov"),
          "published",
          "film.mov",
          { background: "transparent", audio: "none" },
          sha256(film),
          [],
        ],
      );
      assert.deepEqual((await fs.readdir(layer)).sort(), [
        "film.mov",
        "render-report.json",
      ]);
      assert.deepEqual(state.backgrounds, Array(4).fill("transparent"));
      assert.deepEqual(
        [
          report.args.filter((arg: string): boolean => arg === "-i").length,
          report.args.includes("copy"),
          report.args.includes("-an"),
        ],
        [1, true, true],
      );
    });
  });

  test("publishes a layer whose second sample differs from its frame, names the sample and leaves the film's report alone", async () => {
    await withLayer(async ({ folder, state, render }) => {
      // The film's own report, which no layer attempt may touch.
      await fs.mkdir(path.join(folder, "videos"), { recursive: true });
      await fs.writeFile(
        path.join(folder, "videos", "render-report.json"),
        "film\n",
      );
      const layer: string = path.join(folder, "transparent");
      await render();
      const former: Buffer = await fs.readFile(path.join(layer, "film.mov"));
      state.corrupt = true;
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await render();
      assert.equal(result.success, true);
      const report = JSON.parse(
        await fs.readFile(path.join(layer, "render-report.json"), "utf8"),
      );
      assert.deepEqual(
        [report.status, report.profile[0].field, report.findings.length],
        ["published", "sample[1].sha256", 1],
      );
      const film: Buffer = await fs.readFile(path.join(layer, "film.mov"));
      assert.notDeepEqual(film, former);
      assert.equal(report.source.sha256, sha256(film));
      assert.equal(
        await fs.readFile(
          path.join(folder, "videos", "render-report.json"),
          "utf8",
        ),
        "film\n",
      );
    });
  });

  test("streams 16-bit rgba64le frames to both encoder and reference audit pipe for deep delivery formats", async () => {
    await withHost(async (host: IRenderDeliveryHost): Promise<void> => {
      const seenPipeArgs: string[][] = [];
      const seenPipeBytes: number[] = [];
      const deepProfile: AutoMovieHostRender.IDeliveryProfile = {
        ...DELIVERY_PROFILES.film,
        name: "hdr",
        folder: "hdr",
        encoding: {
          ...DELIVERY_PROFILES.film.encoding,
          delivery: AutoMovieRenderVideo.DELIVERY_FORMATS["hevc-pq"],
        },
      };
      const result: IAutoMovieResult<
        AutoMovieHostRender.IRenderVideoResult,
        IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
        AutoMovieHostRender.IRenderFailureOutput | null
      > = await renderVideoImplementation(
        {
          ...host.input,
          delivery: deepProfile,
          host: {
            ...host.input.host,
            async session(props) {
              const session = await host.input.host.session(props);
              return {
                ...session,
                async frame() {
                  return [
                    {
                      pass: "beauty",
                      picture: {
                        width: 2,
                        height: 2,
                        // 8 bytes per pixel (rgba64le) for a 2x2 raster.
                        pixels: new Uint8ClampedArray(2 * 2 * 8).fill(128),
                      },
                    },
                  ];
                },
              };
            },
          },
        },
        async (binary, args, accept, output) => {
          if (args.includes("pipe:0") && args.includes("-xerror")) {
            seenPipeArgs.push([...args]);
            const frames: Buffer[] = await readFrames(output);
            seenPipeBytes.push(
              frames.reduce((sum: number, chunk: Buffer) => sum + chunk.length, 0),
            );
            return "";
          }
          return host.run(binary, args, accept, output);
        },
      );
      assert.equal(result.success, true);
      assert.equal(seenPipeArgs.length, 1);
      const refArgs: string[] = seenPipeArgs[0]!;
      assert.equal(refArgs[refArgs.indexOf("-pix_fmt") + 1], "rgba64le");
      assert.ok(
        refArgs[refArgs.indexOf("-vf") + 1]!.includes("format=rgb48le"),
      );
      // Four 2x2 frames at 8 bytes per pixel = 128 bytes.
      assert.deepEqual(seenPipeBytes, [128]);
    });
  });
});

/** The mixed sound record of a silent one-second film with these lip-sync entries. */
function soundRecord(
  lipSync: IAutoMovieDialogueLipSync[],
): NonNullable<IAutoMovieDrawnVideoResult["sound"]> {
  return {
    file: "soundtrack.wav",
    sha256: "sha256:" + "0".repeat(64),
    receipts: [],
    analysis: {
      version: 2,
      sampleRate: 48_000,
      sampleFrames: 48_000,
      runtimeSeconds: 1,
      integratedLoudness: null,
      truePeakDbtp: null,
      samplePeak: 0,
      clippingSamples: 0,
      longestSilenceSeconds: 1,
      eventAlignment: [],
    },
    loudness: {
      intent: {
        integratedLufs: -23,
        toleranceLu: 0.5,
        maximumTruePeakDbtp: -1,
      },
      source: "ebu-r128-default",
      dialogueLufs: -23,
      ceilingDbtp: -2,
      lines: [],
      master: { mixLufs: null, gainDb: 0, limiterGainDb: 0 },
    },
    lipSync,
  };
}

/** Take every streamed frame, copied because the render uses its bytes again. */
async function readFrames(
  output: AutoMovieHostFfmpeg.IStreams | undefined,
): Promise<Buffer[]> {
  const frames: Buffer[] = [];
  if (output?.stdin !== undefined)
    for await (const chunk of output.stdin) frames.push(Buffer.from(chunk));
  return frames;
}

/** A runner whose encoded film alone shows black, so the encoding added it. */
function addBlackByEncoding(host: IRenderDeliveryHost): AutoMovieHostFfmpeg.IRun {
  return (binary, args, accept, output) =>
    host.run(
      binary,
      args,
      accept,
      args.includes("pipe:0")
        ? {
            ...output,
            stderr: (text: string): void =>
              output?.stderr?.(
                text
                  .split("\n")
                  .filter(
                    (line: string): boolean => !line.includes("lavfi.black_"),
                  )
                  .join("\n"),
              ),
          }
        : output,
    );
}

/** Replace the inode without changing the byte count or relying on timestamp resolution. */
async function replaceMovie(file: string): Promise<void> {
  const data = await fs.readFile(file);
  assert.ok(data.length > 0);
  data[data.length - 1] = data[data.length - 1]! ^ 1;
  const replacement = file + ".replacement";
  await fs.writeFile(replacement, data, { flag: "wx" });
  await fs.rename(replacement, file);
}

async function withHost(run: (host: IRenderDeliveryHost) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-render-"),
  );
  try {
    await run(createRenderDeliveryHost(root));
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
