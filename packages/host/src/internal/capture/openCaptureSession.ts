import type { IAutoMoviePreparationHost } from "@automovie/interface";
import type {
  AutoMovieRenderDrawSession,
  IAutoMovieRenderDrawPage,
} from "@automovie/render";

import type { IAutoMovieHostCaptureSessionInput } from "../../capture/IAutoMovieHostCaptureSessionInput";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import { reportMotionFindings } from "../doctor/reportMotionFindings";
import { PROGRESS_INTERVAL_MS } from "../page/PROGRESS_INTERVAL_MS";
import { reportPageConsole } from "../page/reportPageConsole";
import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { beginCaptureStage } from "./beginCaptureStage";
import { closeAfterCaptureFailure } from "./closeAfterCaptureFailure";

/** Open one subject on a new page, closing the page on admission failure. */
export async function openCaptureSession(
  host: Pick<
    IOpenedCaptureHost,
    "backend" | "browser" | "observe" | "page" | "timeout" | "supersample"
  > & {
    render: Pick<IOpenedCaptureHost["render"], "AutoMovieRenderDrawSession">;
  },
  props: IAutoMovieHostCaptureSessionInput,
): Promise<AutoMovieRenderDrawSession> {
  const openedPage: (() => void) | undefined = beginCaptureStage(
    host.observe,
    "browser-new-page",
  );
  const observe: IAutoMovieHostCaptureSessionInput["observe"] =
    props.observe ?? host.observe;
  const now: () => number = props.now ?? (() => performance.now());

  // The page's latest report, so that a failure tells how far the page came.
  let reported: { text: string; at: number } = {
    text: "nothing",
    at: now(),
  };
  // Every report of the page starts the budget of the pending call again.
  const listeners: Set<() => void> = new Set();
  const hear = (): void => {
    for (const listener of listeners) listener();
  };
  const report = (text: string): void => {
    hear();
    reported = { text: `"${text}"`, at: now() };
    console.error(text);
  };

  // A stage is printed when it begins and when it ends. Its steps between
  // share one line per interval, and each still counts as the latest report.
  const begun = new Map<string, Map<string, Set<string>>>();
  let nextStep: number = 0;
  function describeStage(event: IAutoMoviePreparationHost.IStage): string {
    const stage: string = `${event.producer ?? "mount"}: ${event.subject} ${event.stage}`;
    return event.count === undefined ? stage : `${stage} ${event.count.done}/${event.count.total}`;
  }
  const reportStage = (event: IAutoMoviePreparationHost.IStage): void => {
    const producer = event.producer ?? "mount";
    let subjects = begun.get(producer);
    if (!subjects) {
      subjects = new Map();
      begun.set(producer, subjects);
    }
    let stages = subjects.get(event.subject);
    if (!stages) {
      stages = new Set();
      subjects.set(event.subject, stages);
    }
    const at: number = now();
    if (
      stages.has(event.stage) &&
      (event.count === undefined || event.count.done < event.count.total) &&
      at < nextStep
    ) {
      hear();
      reported = { get text() { return `"${describeStage(event)}"`; }, at };
      return;
    }
    stages.add(event.stage);
    nextStep = at + PROGRESS_INTERVAL_MS;
    report(describeStage(event));
  };

  // A module can fail before installing the draw port, leaving only a timeout.
  // Forward its original browser error while the failed page is still alive.
  const page: IAutoMovieRenderDrawPage & IAutoMovieHostChromium.IPageDiagnostics =
    await host.browser.newPage();
  try {
    let failPage!: (error: Error) => void;
    const failed: Promise<never> = new Promise((_resolve, reject): void => {
      failPage = reject;
    });
    page.on?.("crash", (): void => {
      const error: Error = new Error(
        `The draw page at ${host.page.url} crashed`,
      );
      console.error(error.message);
      failPage(error);
    });
    page.on?.("pageerror", (error: Error): void => {
      console.error("Draw page error:", error.stack ?? error.message);
      failPage(
        new Error(
          `The draw page at ${host.page.url} failed during initialization`,
          { cause: error },
        ),
      );
    });
    page.on?.("console", (message: IAutoMovieHostChromium.IConsoleMessage): void =>
      reportPageConsole("Draw", message, report),
    );
    openedPage?.();
    if (page.exposeFunction !== undefined)
      await Promise.race([failed, page.exposeFunction(
        "__automovieMotionProgress",
        (event: IAutoMoviePreparationHost.IEvent): void => {
          if (event.type === "stage") reportStage(event);
          else if (
            event.type === "statement" && event.milliseconds === undefined
          )
            reportStage({ type: "stage", producer: "staging", subject: event.staging, stage: event.part });
          else {
            hear();
            if (event.type === "findings")
              reportMotionFindings(event.errors, console.error);
          }
        },
      )]);
    return await Promise.race([
      host.render.AutoMovieRenderDrawSession.open({
        page,
        url: host.page.url,
        props: {
          subject: props.subject,
          props: props.props,
          ...(host.supersample === undefined ? {} : { supersample: host.supersample }),
        },
        backend: host.backend,
        timeout: host.timeout,
        progress: (listener: () => void): (() => void) => {
          listeners.add(listener);
          return (): void => void listeners.delete(listener);
        },
        ...(observe === undefined ? {} : { observe }),
        ...(host.page.frameTransport === undefined
          ? {}
          : { frameTransport: host.page.frameTransport }),
      }),
      failed,
    ]);
  } catch (error) {
    console.error(
      `The draw page at ${host.page.url} last reported ${reported.text}, ${((now() - reported.at) / 1000).toFixed(1)} s before it failed. It may be silent for ${host.timeout / 1000} s; --timeout-ms sets another budget.`,
    );
    return closeAfterCaptureFailure(error, page);
  }
}
