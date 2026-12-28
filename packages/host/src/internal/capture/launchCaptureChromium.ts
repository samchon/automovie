import { existsSync } from "node:fs";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import { closeAfterCaptureFailure } from "./closeAfterCaptureFailure";
import { planCaptureChromiumLaunch } from "./planCaptureChromiumLaunch";

/**
 * Launch a headless capture browser and read its version.
 *
 * Playwright names the full Chromium in `executablePath()`, not the headless
 * shell that a headless launch starts, so its own build cannot be looked for
 * beforehand. A failed launch without a named executable therefore always
 * tells how to install one, beside Playwright's own cause.
 *
 * @throws When the named executable is no file, or the browser does not start.
 */
export async function launchCaptureChromium(
  props: AutoMovieHostCapture.ILaunchChromiumProps,
): Promise<AutoMovieHostCapture.IChromiumLaunch> {
  const plan: AutoMovieHostCapture.IChromiumLaunchPlan =
    planCaptureChromiumLaunch(props.backend, props.env);
  if (plan.executablePath !== undefined && !existsSync(plan.executablePath))
    throw new Error(
      `CHROME_PATH names no file: ${plan.executablePath}. Set it to a Chromium executable, or unset it and run ${INSTALL} in the production.`,
    );
  let browser: IAutoMovieHostChromium.IBrowser;
  try {
    browser = await props.chromium.launch({
      headless: true,
      args: plan.args,
      ...(plan.executablePath === undefined
        ? {}
        : { executablePath: plan.executablePath }),
      ...(props.signal === undefined
        ? {}
        : { handleSIGINT: false, handleSIGTERM: false }),
    });
  } catch (error) {
    throw new Error(
      `Chromium did not start for the ${plan.name} backend` +
        (plan.executablePath === undefined
          ? `. If none is installed, run ${INSTALL} in the production, or set CHROME_PATH to a Chromium executable`
          : ` from ${plan.executablePath}`),
      { cause: error },
    );
  }
  try {
    return { browser, backend: `${plan.name}; Chromium ${browser.version()}` };
  } catch (error) {
    return closeAfterCaptureFailure(error, browser);
  }
}

/**
 * Install the headless Chromium build pinned by the production's
 * `playwright-core`.
 */
const INSTALL: string = "npx playwright-core install chromium-headless-shell";
