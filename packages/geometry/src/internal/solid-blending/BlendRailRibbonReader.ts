import type { AutoMovieGeometryConstructionPortBand as PortBand } from "../../geometry/construction/AutoMovieGeometryConstructionPortBand";

export type BlendRailRibbonReader = (
  s: number,
  c: number,
) => ReturnType<typeof PortBand.extendKeptSide>;
