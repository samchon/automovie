import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";

/**
 * Close the browser before stopping its draw page, including on failure.
 *
 * Closing the page also ends the host's prepared-skin reuse: the server
 * stops accepting GETs and the in-memory archive bytes the host retained for
 * its sessions are released, so nothing prepared survives the host.
 */
export async function closeCaptureHost(
  host: Pick<IOpenedCaptureHost, "browser" | "page" | "compiler">,
): Promise<void> {
  try {
    await host.browser.close();
  } finally {
    try {
      await host.page.close();
    } finally {
      host.compiler?.close();
      host.compiler = undefined;
    }
  }
}
