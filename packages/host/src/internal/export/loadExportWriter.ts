import { locateProductionPackage } from "../production/imports/locateProductionPackage";

/**
 * Load the optional writer only for export. A fault inside the installed
 * package is passed on as it is.
 */
export async function loadExportWriter(): Promise<typeof import("@automovie/exchange")> {
  if (
    locateProductionPackage(__dirname, "@automovie/exchange", "process") ===
    null
  )
    throw new Error(
      "Install @automovie/exchange in the production alongside @automovie/host to export.",
    );
  return import("@automovie/exchange");
}
