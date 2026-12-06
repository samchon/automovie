import type { ConstructionPortBandV2 } from "./ConstructionPortBandV2";

/** A port curve's chart point with two clock derivatives. */
export interface ICreateConstructionPortBandEdge {
  point: ConstructionPortBandV2;
  first: ConstructionPortBandV2;
  second: ConstructionPortBandV2;
}
