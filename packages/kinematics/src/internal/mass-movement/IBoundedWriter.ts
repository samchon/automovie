/** State a row's coefficients in order before giving its two bounds. */
export interface IBoundedWriter {
  readonly term: (column: number, factor: number) => void;
  readonly finish: (lower: number, upper: number, unit: number) => void;
}
