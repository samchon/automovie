/** Measures of one person's trunk or limb in millimetres. */
export interface IHumanLimbMeasures {
  /** Tape round the skin at each station of the form. */
  readonly girths: readonly number[];
  /** Name of the person's own girth at the stations where it takes the place of the form's sum. */
  readonly owns?: Readonly<Record<number, string>>;
  /** Height of each swelling over the skin round it. A hollow is negative. */
  readonly swellings: Readonly<Record<string, number>>;
  /** Breadth and depth of the skin at the stations that the person's own measures set. One of the two may be unknown. */
  readonly sections?: Readonly<Record<number, readonly [breadth: number | undefined, depth: number | undefined]>>;
  /** Breadth and depth of the chest over the breasts, where the person states both. */
  readonly chest?: readonly [breadth: number, depth: number];
  /** Distance of the bust points and the tape over them. A chest without breasts has none. */
  readonly breast?: {
    readonly width: number;
    readonly girth: number;
    readonly baseWidth?: number;
    readonly projection?: number;
    readonly fullness?: number;
    readonly sag?: number;
  };
}
