import type * as Playwright from "playwright-core";

import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliChromium } from "../../capture/IAutoMovieCliChromium";
import { AutoMovieCliCapture } from "../../capture/AutoMovieCliCapture";
import { readPageTimeout } from "../page/readPageTimeout";
import { AutoMovieCliPage } from "../../page/AutoMovieCliPage";
import { AutoMovieCliProduction } from "../../production/AutoMovieCliProduction";
import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { beginCaptureStage } from "./beginCaptureStage";

/** Acquire the production draw page and browser for a capture host. */
export async function openCaptureHost(
  props: AutoMovieCliCaptureHost.OpenProps,
): Promise<IOpenedCaptureHost> {
  const { observe } = props;
  const timeout: number = readPageTimeout(props.timeout);

  const render: AutoMovieCliCaptureHost.IRender =
    AutoMovieCliProduction.loadModule<AutoMovieCliCaptureHost.IRender>(
      props.root,
      "@automovie/render",
    );
  const chromium: IAutoMovieCliChromium = AutoMovieCliProduction.loadModule<
    typeof Playwright
  >(props.root, "playwright-core").chromium;

  // Vite's CommonJS entry warns once per load; the command loads it on purpose.
  process.env.VITE_CJS_IGNORE_WARNING = "true";
  const page: AutoMovieCliPage.IServeDrawPageHandle = await AutoMovieCliPage.serveDrawPage({
    root: props.root,
    module: props.module,
    vite: AutoMovieCliProduction.loadModule(props.root, "vite"),
    ...(observe === undefined
      ? {}
      : { begin: beginCaptureStage.bind(undefined, observe) }),
  });
  try {
    const launchedChromium: (() => void) | undefined = beginCaptureStage(
      observe,
      "chromium-launch",
    );
    const launched: Awaited<ReturnType<typeof AutoMovieCliCapture.launchChromium>> =
      await AutoMovieCliCapture.launchChromium({
        chromium,
        backend: props.backend,
        env: props.env,
      });
    launchedChromium?.();
    return {
      render,
      backend: launched.backend,
      root: props.root,
      timeout,
      browser: launched.browser,
      page,
      observe,
    };
  } catch (error) {
    await page.close();
    throw error;
  }
}
