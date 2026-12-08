import type { ConstructionPortBandV2 } from "./ConstructionPortBandV2";

/** A chart curve's point with two derivatives in the band's clock. */
export interface IConstructionPortBandCurve2 {
  p: ConstructionPortBandV2;
  d1: ConstructionPortBandV2;
  d2: ConstructionPortBandV2;
}
