import type { IAutoMovieRenderDrawPage } from "@automovie/render";

import type { IAutoMovieCliChromiumLaunchOptions } from "./IAutoMovieCliChromiumLaunchOptions";

/**
 * The part of `playwright-core`'s `chromium` the capture host calls, declared
 * structurally so the command loads the production's own Playwright at run time
 * and a test passes a double.
 */
export interface IAutoMovieCliChromium {
  /**
   * Start a headless browser with the given switches, from `executablePath`
   * when given.
   */
  launch(
    options: IAutoMovieCliChromiumLaunchOptions,
  ): Promise<IAutoMovieCliChromium.IBrowser>;
}
export namespace IAutoMovieCliChromium {
  /** A launched browser: its version, its pages, and its end. */
  export interface IBrowser {
    /** The browser's version, such as `131.0.6778.33`. */
    version(): string;

    /** Open a fresh page. */
    newPage(): Promise<
      IAutoMovieRenderDrawPage & IAutoMovieCliChromium.IPageDiagnostics
    >;

    /** End the browser and every page it holds. */
    close(): Promise<void>;
  }

  /** A page's optional browser event subscription. */
  export interface IPageDiagnostics {
    /**
     * Optional browser diagnostics; portable draw-only drivers need not emit
     * browser events.
     */
    on?: IAutoMovieCliChromium.IPageEvents;
  }

  /**
   * Subscribe a listener to the page's uncaught errors (`pageerror`) or to its
   * console messages (`console`).
   */
  export interface IPageEvents {
    (event: "pageerror", listener: (error: Error) => void): unknown;
    (
      event: "console",
      listener: (message: IAutoMovieCliChromium.IConsoleMessage) => void,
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
