import type { IAutoMoviePreparedModelReader } from "@automovie/interface";

/** A posed drawing reads the assembly again for its surface and any occurrence coats. */
export function partReaderDemand(
  request: IAutoMoviePreparedModelReader.IPartRequest,
): IDemand {
  const tables = request.model?.tables;
  const mass: boolean = tables?.includes("repose") === true;
  const display: boolean = mass || tables?.includes("pose") === true || tables?.includes("mesh") === true;
  return { mass, display };
}

interface IDemand {
  readonly mass: boolean;
  readonly display: boolean;
}
