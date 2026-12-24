import type { IAutoMoviePlayback } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { planCaptureChromiumLaunch } from "../capture/planCaptureChromiumLaunch";
import { PAGE_TIMEOUT_DEFAULT } from "../page/PAGE_TIMEOUT_DEFAULT";
import type { ISilenceLimit } from "./ISilenceLimit";
import { createSilenceLimit } from "./createSilenceLimit";
import { listPlaybackGaps } from "./listPlaybackGaps";

/**
 * Record a page that plays a film, through the playback it declares on its
 * window.
 *
 * It waits for the first frame, gives the page the window in which the film has
 * its own pixels, and then records the asked seconds with every frame shown. It
 * knows no control, text or layout of the page.
 *
 * @throws When the page declares no playback or an incomplete one, cannot draw
 *   its first frame, or is silent longer than the budget.
 */
export async function recordReviewPlayback(
  props: AutoMovieHostReview.IPlaybackProps,
): Promise<AutoMovieHostReview.IPlaybackRecord> {
  const chromium: IRecordingChromium = props.chromium as IRecordingChromium;
  const silence: ISilenceLimit = createSilenceLimit(
    props.timeout ?? PAGE_TIMEOUT_DEFAULT,
  );
  const plan: AutoMovieHostCapture.IChromiumLaunchPlan =
    planCaptureChromiumLaunch("gpu", props.env);
  await fs.mkdir(props.out, { recursive: true });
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
  });
  try {
    const page: IRecordingPage = await browser.newPage();
    const errors: string[] = [];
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
        const missing: string[] = await page.evaluate(listMissing, MEMBERS);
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

    const film: IRecordedFilm = await page.evaluate(readFilm, undefined);
    const window: IAutoMoviePlayback.ISize = await fitWindow(page, film.size);
    const video: string = path.join(props.out, "playback.webm");
    await page.screencast.start({ path: video, size: window });
    const frames: IAutoMoviePlayback.IFrame[] = await page.evaluate(
      playFrames,
      props.seconds,
    );
    await page.screencast.stop();
    return {
      version: 2,
      video,
      ...film,
      frames,
      dropped: listPlaybackGaps(frames, film.frameRate),
      errors,
    };
  } finally {
    await browser.close();
  }
}

/**
 * Give the page the window it asks for. A layout may ask for another one there,
 * so it is asked again; after {@link FITS} answers the last window stays.
 */
async function fitWindow(
  page: IRecordingPage,
  film: IAutoMoviePlayback.ISize,
): Promise<IAutoMoviePlayback.ISize> {
  let window: IAutoMoviePlayback.ISize = evenSize(film);
  await page.setViewportSize(window);
  for (let k: number = 0; k < FITS; k++) {
    const asked: IAutoMoviePlayback.ISize = evenSize(
      await page.evaluate(readPage, undefined),
    );
    if (asked.width === window.width && asked.height === window.height) break;
    window = asked;
    await page.setViewportSize(window);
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
}

/** A launched browser. */
interface IRecordingBrowser {
  newPage(): Promise<IRecordingPage>;
  close(): Promise<void>;
}

/** The page calls a recording makes. */
interface IRecordingPage {
  readonly screencast: IRecordingScreencast;
  on(event: "pageerror", listener: (error: Error) => void): unknown;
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
