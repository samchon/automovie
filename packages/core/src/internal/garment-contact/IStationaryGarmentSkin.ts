/** Fit-local workspace. The body suffixes are immutable across cloth trials. */
export interface IStationaryGarmentSkin {
  readonly scale: number;
  readonly position: Float64Array;
  readonly predicted: Float64Array;
  readonly visit: (
    end: Float64Array,
    margin: number,
    run: (from: number, to: number) => void,
  ) => void;
}
