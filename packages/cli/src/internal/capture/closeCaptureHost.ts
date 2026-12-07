import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";

/** Close the browser before stopping its draw page, including on failure. */
export async function closeCaptureHost(
  host: Pick<IOpenedCaptureHost, "browser" | "page">,
): Promise<void> {
  try {
    await host.browser.close();
  } finally {
    await host.page.close();
  }
}
