import { AutoMovieCompilerPresentation } from "@automovie/compiler";
import type { IAutoMoviePlayback } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { planCaptureChromiumLaunch } from "../capture/planCaptureChromiumLaunch";
import { checkInterruption } from "../command/checkInterruption";
import { closeOnAbort } from "../command/closeOnAbort";
import { PAGE_TIMEOUT_DEFAULT } from "../page/PAGE_TIMEOUT_DEFAULT";
import { TIMER_LIMIT } from "../page/TIMER_LIMIT";
import { reportPageConsole } from "../page/reportPageConsole";
import { readPublicationTargetStat } from "../publication/readPublicationTargetStat";
import { withPublication } from "../publication/withPublication";
import { publishRenderAttempt } from "../render/publishRenderAttempt";
import type { ISilenceLimit } from "./ISilenceLimit";
import { createSilenceLimit } from "./createSilenceLimit";

/**
 * Record a page that plays a film, through the playback it declares on its
 * window.
 *
 * It waits for the first frame, gives the page the window in which the film has
 * its own pixels, and then records the asked seconds with every frame shown. It
 * knows no control, text or layout of the page.
 *
 * @throws When the page declares no playback or an incomplete one, cannot draw
 *   its first frame, or is silent longer than the budget, or when the recording
 *   is aborted.
 */
export async function recordReviewPlayback(
  props: AutoMovieHostReview.IPlaybackProps,
): Promise<AutoMovieHostReview.IPlaybackRecord> {
  const { signal }: AutoMovieHostReview.IPlaybackProps = props;
  const timeout: number = props.timeout ?? PAGE_TIMEOUT_DEFAULT;
  const fits: boolean = timeout > 0 && timeout <= TIMER_LIMIT;
  if (!fits)
    throw new RangeError(
      `Playback recording timeout must be positive and at most ${TIMER_LIMIT} ms, got ${timeout}`,
    );
  // The silence timer also waits through the whole requested playback.
  const wait: number = timeout + props.seconds * 1000;
  const recordable: boolean = props.seconds >= 0 && wait <= TIMER_LIMIT;
  if (!recordable)
    throw new RangeError(
      `Playback recording seconds must be nonnegative and fit in ${TIMER_LIMIT - timeout} ms, got ${props.seconds}`,
    );
  const chromium: IRecordingChromium = props.chromium as IRecordingChromium;
  const silence: ISilenceLimit = createSilenceLimit(timeout);
  const plan: AutoMovieHostCapture.IChromiumLaunchPlan =
    planCaptureChromiumLaunch("gpu", props.env);
  const video: string = path.join(props.out, "playback.webm");
  const report: string = path.join(props.out, "playback.json");
  return withPublication({
    output: video, report, prefix: ".playback-", reservation: path.join(props.out, ".playback.lock"),
  }, async ({ staging, guard, retained, checkStage }) => {
    const candidate: string = path.join(staging, "playback.webm");
    const recorded = await capturePlayback(props, chromium, silence, plan, wait, candidate, video);
    await checkStage();
    const movie = await readPublicationTargetStat(candidate);
    if (!movie?.isFile || movie.size === 0n)
      throw new Error(`Expected a nonempty playback.webm recording at ${candidate}.`);
    const pendingReport: string = path.join(staging, "playback.json");
    await fs.writeFile(pendingReport, JSON.stringify(recorded, null, 2), { flag: "wx" });
    await checkInterruption(signal);
    await checkStage();
    await publishRenderAttempt({
      candidate, video, pendingReport, report, previous: path.join(staging, "previous.webm"),
    }, retained, guard, signal);
    return recorded;
  });
}

/** Finish writing the private movie and release the browser before publishing either file. */
async function capturePlayback(
  props: AutoMovieHostReview.IPlaybackProps,
  chromium: IRecordingChromium,
  silence: ISilenceLimit,
  plan: AutoMovieHostCapture.IChromiumLaunchPlan,
  wait: number,
  stagedVideo: string,
  video: string,
): Promise<AutoMovieHostReview.IPlaybackRecord> {
  const { signal } = props;
  let closeBrowser: (() => Promise<void>) | undefined;
  let recorded: AutoMovieHostReview.IPlaybackRecord | undefined;
  let primary: unknown;
  let hasPrimary: boolean = false;
  const cleanupErrors: unknown[] = [];
  try {
    const browser: IRecordingBrowser = await chromium.launch({
      headless: true,
      args: [
        ...plan.args,
        "--autoplay-policy=no-user-gesture-required",
        "--disable-background-timer-throttling",
      ],
      ...(plan.executablePath === undefined
        ? {}
        : { executablePath: plan.executablePath }),
      ...(signal === undefined
        ? {}
        : { handleSIGINT: false, handleSIGTERM: false }),
    });
    closeBrowser = closeOnAbort((): Promise<void> => browser.close(), signal);
    signal?.throwIfAborted();
    const page: IRecordingPage = await browser.newPage();
    const errors: string[] = [];
    page.on("console", (message: IAutoMovieHostChromium.IConsoleMessage): void =>
      reportPageConsole("Recorded", message),
    );
    await page.exposeFunction("__automovieMotionProgress", silence.hear);
    const failed: Promise<never> = new Promise((_resolve, reject): void => {
      page.on("pageerror", (error: Error): void => {
        errors.push(error.message);
        console.error("Recorded page error:", error.stack ?? error.message);
        reject(
          new Error(`The page at ${props.url} failed before its first frame`, {
            cause: error,
          }),
        );
      });
    });
    await Promise.race([
      (async (): Promise<void> => {
        // Playwright's own limits cannot be restarted; zero turns them off.
        await silence.wait(
          `Loading ${props.url}`,
          page.goto(props.url, { waitUntil: "domcontentloaded", timeout: 0 }),
        );
        await silence.wait(
          `Declaring window.__automoviePlayback on ${props.url}`,
          page.waitForFunction(isDeclared, undefined, { timeout: 0 }),
        );
        const missing: string[] = await readWithSilence(
          silence,
          `Checking window.__automoviePlayback on ${props.url}`,
          page.evaluate(listMissing, MEMBERS),
        );
        if (missing.length !== 0)
          throw new Error(
            `window.__automoviePlayback of ${props.url} has no ${missing.join(", ")}`,
          );
        await silence.wait(
          "Showing the first frame",
          page.evaluate(waitReady, undefined),
        );
      })(),
      failed,
    ]);

    const film: IRecordedFilm = await readWithSilence(
      silence,
      `Reading film metadata from ${props.url}`,
      page.evaluate(readFilm, undefined),
    );
    const window: IAutoMoviePlayback.ISize = await fitWindow(
      page,
      film.size,
      silence,
    );
    await silence.wait(
      "Starting playback screencast",
      page.screencast.start({ path: stagedVideo, size: window }),
    );
    const playbackLimit: ISilenceLimit = createSilenceLimit(wait);
    let frames: IAutoMoviePlayback.IFrame[];
    try {
      frames = await readWithSilence(
        playbackLimit,
        `Recording ${props.seconds} s of playback from ${props.url}`,
        page.evaluate(playFrames, props.seconds),
      );
      await silence.wait(
        "Stopping playback screencast",
        page.screencast.stop(),
      );
    } catch (recordError) {
      await silence
        .wait("Stopping playback screencast after failure", page.screencast.stop())
        .catch((): void => undefined);
      throw recordError;
    }
    await checkInterruption(signal);
    recorded = {
      version: 2,
      video,
      ...film,
      frames,
      dropped: AutoMovieCompilerPresentation.gaps(frames, film.frameRate),
      errors,
    };
  } catch (error) {
    primary = error;
    hasPrimary = true;
  } finally {
    if (closeBrowser !== undefined) {
      try {
        await closeBrowser();
      } catch (closeError) {
        cleanupErrors.push(closeError);
      }
    }
  }
  if (hasPrimary) {
    if (cleanupErrors.length > 0)
      throw new AggregateError(
        [primary, ...cleanupErrors],
        "Playback recording and cleanup failed.",
        { cause: primary },
      );
    throw primary;
  }
  if (cleanupErrors.length === 1) throw cleanupErrors[0];
  if (cleanupErrors.length > 1)
    throw new AggregateError(
      cleanupErrors,
      "Playback cleanup failed.",
      { cause: cleanupErrors[0] },
    );
  return recorded!;
}

/** Await a typed page call within a silence budget. */
async function readWithSilence<T>(
  silence: ISilenceLimit,
  what: string,
  task: Promise<T>,
): Promise<T> {
  let result!: T;
  await silence.wait(
    what,
    task.then((value: T): void => {
      result = value;
    }),
  );
  return result;
}

/**
 * Give the page the window it asks for. A layout may ask for another one there,
 * so it is asked again; after {@link FITS} answers the last window stays.
 */
async function fitWindow(
  page: IRecordingPage,
  film: IAutoMoviePlayback.ISize,
  silence: ISilenceLimit,
): Promise<IAutoMoviePlayback.ISize> {
  let window: IAutoMoviePlayback.ISize = evenSize(film);
  await silence.wait(
    "Sizing the playback window",
    page.setViewportSize(window),
  );
  for (let k: number = 0; k < FITS; k++) {
    const asked: IAutoMoviePlayback.ISize = evenSize(
      await readWithSilence(
        silence,
        "Reading the playback window size",
        page.evaluate(readPage, undefined),
      ),
    );
    if (asked.width === window.width && asked.height === window.height) break;
    window = asked;
    await silence.wait(
      "Sizing the playback window",
      page.setViewportSize(window),
    );
  }
  return window;
}

/** Round up to the even sides that the recorded video has. */
function evenSize(size: IAutoMoviePlayback.ISize): IAutoMoviePlayback.ISize {
  return {
    width: 2 * Math.ceil(size.width / 2),
    height: 2 * Math.ceil(size.height / 2),
  };
}

// The functions below run in the page, so each reads nothing outside itself.

function isDeclared(): boolean {
  return (
    (globalThis as IAutoMoviePlayback.IHost).__automoviePlayback !== undefined
  );
}

function listMissing(members: readonly string[]): string[] {
  const playback: object = (globalThis as IAutoMoviePlayback.IHost)
    .__automoviePlayback!;
  return members.filter((member: string): boolean => !(member in playback));
}

async function waitReady(): Promise<void> {
  await (globalThis as IAutoMoviePlayback.IHost).__automoviePlayback!.ready;
}

function readFilm(): IRecordedFilm {
  const { size, frameRate }: IAutoMoviePlayback = (
    globalThis as IAutoMoviePlayback.IHost
  ).__automoviePlayback!;
  return { size: { width: size.width, height: size.height }, frameRate };
}

function readPage(): IAutoMoviePlayback.ISize {
  return (globalThis as IAutoMoviePlayback.IHost).__automoviePlayback!.page();
}

async function playFrames(
  seconds: number,
): Promise<IAutoMoviePlayback.IFrame[]> {
  const playback: IAutoMoviePlayback = (globalThis as IAutoMoviePlayback.IHost)
    .__automoviePlayback!;
  const frames: IAutoMoviePlayback.IFrame[] = [];
  const started: number = performance.now() / 1000;
  const stop: () => void = playback.presented(
    ({ mediaTime, wallTime }: IAutoMoviePlayback.IFrame): void => {
      frames.push({ mediaTime, wallTime: wallTime - started });
    },
  );
  await playback.play();
  const played: Promise<void> = new Promise((resolve: () => void): void => {
    setTimeout(resolve, seconds * 1000);
  });
  await played;
  stop();
  playback.pause();
  return frames;
}

/** Members a declared playback must have. */
const MEMBERS: readonly (keyof IAutoMoviePlayback)[] = [
  "duration",
  "currentTime",
  "paused",
  "size",
  "frameRate",
  "ready",
  "play",
  "pause",
  "page",
  "presented",
];

/** Times a page is asked for its window: two layouts and a repetition each. */
const FITS: number = 4;

/** What is read of a film before it is recorded. */
type IRecordedFilm = Pick<
  AutoMovieHostReview.IPlaybackRecord,
  "size" | "frameRate"
>;

/** The part of `playwright-core`'s `chromium` a playback recording calls. */
interface IRecordingChromium {
  launch(options: IRecordingChromiumLaunchOptions): Promise<IRecordingBrowser>;
}

interface IRecordingChromiumLaunchOptions {
  headless: true;
  args: string[];
  executablePath?: string;
  handleSIGINT?: false;
  handleSIGTERM?: false;
}

/** A launched browser. */
interface IRecordingBrowser {
  newPage(): Promise<IRecordingPage>;
  close(): Promise<void>;
}

/** The page calls a recording makes. */
interface IRecordingPage {
  readonly screencast: IRecordingScreencast;
  readonly on: IAutoMovieHostChromium.IPageEvents;
  exposeFunction(name: string, callback: () => void): Promise<unknown>;
  goto(url: string, options: IRecordingPageGotoOptions): Promise<unknown>;
  waitForFunction(
    run: () => boolean,
    input: undefined,
    options: IRecordingPageWaitOptions,
  ): Promise<unknown>;
  evaluate<Input, Output>(
    run: (input: Input) => Output | Promise<Output>,
    input: Input,
  ): Promise<Output>;
  setViewportSize(size: IAutoMoviePlayback.ISize): Promise<void>;
}

interface IRecordingPageGotoOptions extends IRecordingPageWaitOptions {
  waitUntil: "domcontentloaded";
}

interface IRecordingPageWaitOptions {
  timeout: number;
}

/** The recorder of a page. */
interface IRecordingScreencast {
  start(options: IRecordingScreencastOptions): Promise<unknown>;
  stop(): Promise<void>;
}

interface IRecordingScreencastOptions {
  path: string;
  size: IAutoMoviePlayback.ISize;
}
