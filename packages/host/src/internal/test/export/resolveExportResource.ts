import type { IAutoMovieExportResource } from "@automovie/interface";

/** Exercise a production-local import deferred until a resource is selected. */
export async function resolveExportResource(
  asset: IAutoMovieExportResource,
): Promise<Uint8Array | null> {
  const { exportRequest }: typeof import("./exportRequest") = await import("./exportRequest");
  return asset.id === exportRequest.model ? new Uint8Array([97, 98, 99]) : null;
}
