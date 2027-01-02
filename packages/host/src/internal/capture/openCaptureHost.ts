import type * as Playwright from "playwright-core";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import type { AutoMovieHostPage } from "../../page/AutoMovieHostPage";
import { closeOnAbort } from "../command/closeOnAbort";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { PAGE_TIMEOUT_DEFAULT } from "../page/PAGE_TIMEOUT_DEFAULT";
import { serveProductionDrawPage } from "../page/serveProductionDrawPage";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { beginCaptureStage } from "./beginCaptureStage";
import { closeAfterCaptureFailure } from "./closeAfterCaptureFailure";
import { launchCaptureChromium } from "./launchCaptureChromium";

/** Acquire the production draw page and browser for a capture host. */
export async function openCaptureHost(
  props: AutoMovieHostCaptureSession.IOpenProps,
  slot?: IFrameBufferSlot,
): Promise<IOpenedCaptureHost> {
  const { observe, signal }: AutoMovieHostCaptureSession.IOpenProps = props;
  const timeout: number = props.timeout ?? PAGE_TIMEOUT_DEFAULT;

  const render: AutoMovieHostCaptureSession.IRender =
    loadProductionDependency<AutoMovieHostCaptureSession.IRender>(
      props.root,
      "@automovie/render",
    );
  const chromium: IAutoMovieHostChromium = loadProductionDependency<
    typeof Playwright
  >(props.root, "playwright-core").chromium;

  const beginTrial = props.beginArchiveTrial?.bind(props);
  const page: AutoMovieHostPage.IServeDrawPageHandle = await serveProductionDrawPage({
    root: props.root,
    module: props.module,
    ...(beginTrial && { beginArchiveTrial: beginTrial }),
    vite: loadProductionDependency(props.root, "vite"),
    ...(props.sdkIdentity === undefined ? {} : { sdkIdentity: props.sdkIdentity }),
    ...(props.reuseArchives === true ? { reuseArchives: true } : {}),
    ...(observe === undefined
      ? {}
      : { begin: beginCaptureStage.bind(undefined, observe) }),
    ...(signal === undefined ? {} : { signal }),
  }, slot);
  let browser: IAutoMovieHostChromium.IBrowser | undefined;
  try {
    signal?.throwIfAborted();
    const launchedChromium: (() => void) | undefined = beginCaptureStage(
      observe,
      "chromium-launch",
    );
    const launched: AutoMovieHostCapture.IChromiumLaunch =
      await launchCaptureChromium({
        chromium,
        backend: props.backend,
        env: props.env,
        ...(signal === undefined ? {} : { signal }),
      });
    browser = {
      version: (): string => launched.browser.version(),
      newPage: (): ReturnType<IAutoMovieHostChromium.IBrowser["newPage"]> =>
        launched.browser.newPage(),
      close: closeOnAbort(
        (): Promise<void> => launched.browser.close(),
        signal,
      ),
    };
    signal?.throwIfAborted();
    launchedChromium?.();
    return {
      render,
      // The renderer's default of two leaves the name as it was.
      backend:
        props.supersample === undefined || props.supersample === 2
          ? launched.backend
          : `${launched.backend}; supersample ${props.supersample}`,
      ...(props.supersample === undefined ? {} : { supersample: props.supersample }),
      root: props.root,
      timeout,
      browser,
      page,
      observe,
    };
  } catch (error) {
    return browser === undefined
      ? closeAfterCaptureFailure(error, page)
      : closeAfterCaptureFailure(error, browser, page);
  }
}
