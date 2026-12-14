import type { AutoMovieCoreConstructionPortBand as PortBand } from "../../geometry/AutoMovieCoreConstructionPortBand";

export type BlendRailRibbonReader = (
  s: number,
  c: number,
) => ReturnType<typeof PortBand.extendKeptSide>;
