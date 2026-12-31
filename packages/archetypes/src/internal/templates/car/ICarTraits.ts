/** Derived traits shared by body construction, laws and mirror pairs. */
export interface ICarTraits {
  readonly rows: 1 | 2;
  readonly rear: "lid" | "hatch" | "room" | "bed";
  readonly parted: boolean;
  readonly sliding: boolean;
  readonly passes: boolean;
}
