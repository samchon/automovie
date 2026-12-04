import type { AutoMovieCliCaptureTypes } from "../../capture/AutoMovieCliCaptureTypes";
import type { IAutoMovieCliChromium } from "../../capture/IAutoMovieCliChromium";
import { AutoMovieCliCapture } from "../../capture/AutoMovieCliCapture";

/** Launch a headless capture browser and read its version. */
export async function launchCaptureChromium(
  props: AutoMovieCliCaptureTypes.LaunchChromiumProps,
): Promise<AutoMovieCliCaptureTypes.ChromiumLaunch> {
  const plan: ReturnType<typeof AutoMovieCliCapture.planChromiumLaunch> =
    AutoMovieCliCapture.planChromiumLaunch(props.backend, props.env);
  let browser: IAutoMovieCliChromium.IBrowser;
  try {
    browser = await props.chromium.launch({
      headless: true,
      args: plan.args,
      ...(plan.executablePath === undefined
        ? {}
        : { executablePath: plan.executablePath }),
    });
  } catch (error) {
    const message: string =
      error instanceof Error ? error.message : String(error);
    if (/executable doesn't exist|executable does not exist/iu.test(message))
      throw new Error(
        `No Chromium is installed for capture; run ${INSTALL} in the production, or set CHROME_PATH to a Chromium executable`,
        { cause: error },
      );
    throw new Error(`Chromium did not start for the ${plan.name} backend`, {
      cause: error,
    });
  }
  return { browser, backend: `${plan.name}; Chromium ${browser.version()}` };
}

/**
 * The command that installs the Chromium build the production's
 * `playwright-core` pins for headless use; `playwright-core`'s own command, so
 * the revision is the one the production launches.
 */
const INSTALL: string = "npx playwright-core install chromium-headless-shell";
