import type {
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFolderOpenProps,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieCapturePlanRequest,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliCaptureHostInput } from "../../capture/IAutoMovieCliCaptureHostInput";
import { capturePreparedSession } from "./capturePreparedSession";

type Host = Parameters<typeof capturePreparedSession>[0];
type Session = Parameters<typeof capturePreparedSession>[1];

const PLAN = { planned: true } as unknown as IAutoMovieCapturePlan;
const RECORD = { state: "complete" } as unknown as IAutoMovieCaptureCompleteRecord;
const FOLDER = { folder: true };
const REQUEST = { round: "r2", compare: "r1" } as unknown as IAutoMovieCapturePlanRequest;

/** A host whose Render records each call, and a session that records its own. */
function recording(root: string, sound?: object, failure?: Error) {
  const log: string[] = [];
  const plans: IAutoMovieCapturePlanProps[] = [];
  const folders: IAutoMovieCaptureFolderOpenProps[] = [];
  const runs: IAutoMovieRunCaptureProps[] = [];
  const spoken: unknown[] = [];
  const render = {
    AutoMovieRenderVideo: { frameRate: (fps: number): [number, number] => [fps * 1000, 1001] },
    AutoMovieRenderAudio: {
      admitDialogue: async (input: AutoMovieCliCaptureHost.IAdmitDialogueInput) => {
        log.push("admit");
        // The reader resolves a sound file against the production.
        const text: string = new TextDecoder().decode(await input.read("line.txt"));
        return [{ text, frameRate: input.frameRate, totalFrames: input.totalFrames }];
      },
      planDialogueMouths: (input: AutoMovieCliCaptureHost.IPlanDialogueMouthsInput) => ({ mouths: input }),
    },
    AutoMovieRenderCapture: {
      plan: (props: IAutoMovieCapturePlanProps): IAutoMovieCapturePlan => {
        log.push("plan");
        plans.push(props);
        return PLAN;
      },
      run: async (props: IAutoMovieRunCaptureProps): Promise<IAutoMovieCaptureCompleteRecord> => {
        log.push("run");
        runs.push(props);
        if (failure !== undefined) throw failure;
        return RECORD;
      },
    },
    AutoMovieRenderCaptureFolder: {
      open: async (props: IAutoMovieCaptureFolderOpenProps) => {
        log.push("folder");
        folders.push(props);
        return FOLDER;
      },
    },
  };
  const session = {
    subject: { name: "hero", fps: 24, durationSeconds: 2, ...(sound === undefined ? {} : { sound }) },
    speak: async (track: unknown): Promise<void> => {
      log.push("speak");
      spoken.push(track);
    },
    drawing: async (cell: unknown, plan: unknown) => ({ cell, plan }),
    close: async (): Promise<void> => {
      log.push("close");
    },
  };
  const stages: string[] = [];
  const host = {
    render,
    root,
    observe: (activity: AutoMovieCliCaptureHost.Activity): void => {
      stages.push(`${activity.type} ${"stage" in activity ? activity.stage : ""}`);
    },
  } as unknown as Host;
  return { host, session: session as unknown as Session, log, plans, folders, runs, spoken, stages };
}

describe("capturePreparedSession", () => {
  test("captures into the default folder under the production, with the request's rounds, and closes the session", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { host, session, log, folders, runs, stages } = recording(root);
      const admitted: string[] = [];
      const props: IAutoMovieCliCaptureHostInput = {
        request: REQUEST,
        props: null,
        admitFolder: (folder: string): void => {
          admitted.push(folder);
        },
      };
      assert.equal(await capturePreparedSession(host, session, props), RECORD);
      // The folder is media/capture/<subject> resolved against the production.
      const folder: string = path.join(root, "media", "capture", "hero");
      assert.deepEqual(admitted, [folder]);
      assert.equal(folders[0]!.root, folder);
      assert.deepEqual([folders[0]!.round, folders[0]!.compare], ["r2", "r1"]);
      assert.equal("resume" in folders[0]!, false);
      assert.deepEqual(log, ["plan", "folder", "run", "close"]);
      // Outside a git checkout the revision is unrecorded.
      assert.equal(runs[0]!.revision, "unrecorded");
      assert.deepEqual(stages, ["requested capture-run", "acknowledged capture-run"]);
    });
  });

  test("resolves a configured folder and reopens it for reuse only when the resume asks to reuse", async () => {
    await withRoot(async (root: string): Promise<void> => {
      for (const [out, reuse] of [
        ["shots", false],
        [path.join(root, "elsewhere"), true],
      ] as const) {
        const { host, session, folders } = recording(root);
        const resume: IAutoMovieRunCaptureProps.IResume = { source: "s", reuse, reused: (): void => {} };
        await capturePreparedSession(host, session, { request: REQUEST, props: null, out, resume });
        assert.equal(folders[0]!.root, path.resolve(root, out));
        assert.equal(folders[0]!.resume, reuse ? true : undefined);
      }
    });
  });

  test("speaks a film's dialogue on its exact frame rate before planning", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "line.txt"), "hello");
      const sound = { speakers: [{ speaker: "a", actor: "hero" }] };
      const { host, session, log, spoken } = recording(root, sound);
      await capturePreparedSession(host, session, { request: REQUEST, props: null });
      assert.deepEqual(log, ["admit", "speak", "plan", "folder", "run", "close"]);
      const frameRate = { numerator: 24000, denominator: 1001 };
      assert.deepEqual(spoken, [
        {
          mouths: {
            lines: [{ text: "hello", frameRate, totalFrames: 48 }],
            speakers: sound.speakers,
            frameRate,
          },
        },
      ]);
    });
  });

  test("closes the session when the capture fails", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const failure: Error = new Error("draw failed");
      const { host, session, log } = recording(root, undefined, failure);
      await assert.rejects(capturePreparedSession(host, session, { request: REQUEST, props: null }), (error: unknown) => error === failure);
      assert.deepEqual(log, ["plan", "folder", "run", "close"]);
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-prepared-")));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
