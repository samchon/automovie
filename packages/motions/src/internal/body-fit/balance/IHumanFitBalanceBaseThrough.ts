import type {
  ThroughKind,
} from "./i-human-fit-balance-base-through/ThroughKind";

/**
 * Which corners a half-plane passes through: a side of the base (a polygon's
 * edge or a segment's side) the line through `p` and `q`, a cap the line
 * across the segment at its end `p` with `q` its other end, a point's axis
 * half-plane its one corner `p`.
 */
export interface IHumanFitBalanceBaseThrough {
  /**
   * The half-plane's kind.
   */
  kind: ThroughKind;

  /**
   * Its first corner; a cap's own end.
   */
  p: number;

  /**
   * Its second corner; a cap's other end; `p` for a point.
   */
  q: number;
}
