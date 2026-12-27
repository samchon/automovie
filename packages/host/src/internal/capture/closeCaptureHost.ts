import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { closeAfterCaptureFailure } from "./closeAfterCaptureFailure";

/**
 * Close the browser before stopping its draw page, including on failure.
 *
 * Closing the page also ends the host's reuse of stored archives: the server
 * stops accepting GETs and the in-memory archive bytes the host retained for
 * its sessions are released, so nothing prepared survives the host.
 */
export async function closeCaptureHost(
  host: Pick<IOpenedCaptureHost, "browser" | "page">,
): Promise<void> {
  try {
    await host.browser.close();
  } catch (error) {
    return closeAfterCaptureFailure(error, host.page);
  }
  await host.page.close();
}
