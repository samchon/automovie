import type { AutoMovieEngineConstructionPortBand as PortBand } from "../../geometry/AutoMovieEngineConstructionPortBand";

export type ICarrySolidBlendRailRibbon = (
  s: number,
  c: number,
) => ReturnType<typeof PortBand.extendKeptSide>;
