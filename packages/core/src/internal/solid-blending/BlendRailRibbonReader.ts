import type { AutoMovieCoreConstructionPortBand as PortBand } from "../../geometry/construction/AutoMovieCoreConstructionPortBand";

export type BlendRailRibbonReader = (
  s: number,
  c: number,
) => ReturnType<typeof PortBand.extendKeptSide>;
