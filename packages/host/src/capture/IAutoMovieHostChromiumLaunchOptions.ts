/** Headless Chromium options passed to the production's Playwright instance. */
export interface IAutoMovieHostChromiumLaunchOptions {
  /** Run Chromium without a visible window. */
  headless: true;

  /** Switches selected for the requested capture backend. */
  args: string[];

  /** Executable path when the backend selects an explicit Chromium binary. */
  executablePath?: string;

  /**
   * False when the caller closes the browser on SIGINT, which Playwright
   * otherwise kills it on and ends the process.
   */
  handleSIGINT?: false;

  /** False when the caller closes the browser on SIGTERM. */
  handleSIGTERM?: false;
}
