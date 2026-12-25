import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";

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
  } finally {
    await host.page.close();
  }
}
