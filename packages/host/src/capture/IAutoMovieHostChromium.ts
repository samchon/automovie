import type { IAutoMoviePreparationHost } from "@automovie/interface";
import type { IAutoMovieRenderDrawPage } from "@automovie/render";

import type { IAutoMovieHostChromiumLaunchOptions } from "./IAutoMovieHostChromiumLaunchOptions";

/**
 * Structural Chromium contract so capture can load the production's Playwright
 * at runtime.
 */
export interface IAutoMovieHostChromium {
  /** Launch headless. Use `executablePath` when supplied. */
  launch(
    options: IAutoMovieHostChromiumLaunchOptions,
  ): Promise<IAutoMovieHostChromium.IBrowser>;
}

/** The browser and page contracts a launch returns. */
export namespace IAutoMovieHostChromium {
  /** A launched browser: its version, its pages, and its end. */
  export interface IBrowser {
    /** The browser's version, such as `131.0.6778.33`. */
    version(): string;

    /** Open a fresh page. */
    newPage(): Promise<
      IAutoMovieRenderDrawPage & IAutoMovieHostChromium.IPageDiagnostics
    >;

    /** End the browser and every page it holds. */
    close(): Promise<void>;
  }

  /** A page's optional browser event subscription. */
  export interface IPageDiagnostics {
    /** Bind the host's preparation observer before the production loads. */
    exposeFunction?(
      name: string,
      callback: NonNullable<
        IAutoMoviePreparationHost["__automovieMotionProgress"]
      >,
    ): Promise<unknown>;

    /** Portable draw-only drivers may omit browser diagnostics. */
    on?: IAutoMovieHostChromium.IPageEvents;
  }

  /** Subscribe to renderer crashes, uncaught page errors or console messages. */
  export interface IPageEvents {
    /** A crashed renderer cannot deliver a JavaScript error. */
    (event: "crash", listener: () => void): unknown;

    /** Subscribe to uncaught page errors. */
    (event: "pageerror", listener: (error: Error) => void): unknown;

    /** Subscribe to console messages. */
    (
      event: "console",
      listener: (message: IAutoMovieHostChromium.IConsoleMessage) => void,
    ): unknown;
  }

  /** One message the page wrote to its console. */
  export interface IConsoleMessage {
    /** The message's console level, such as `log` or `error`. */
    type(): string;

    /** The message's text. */
    text(): string;
  }
}
