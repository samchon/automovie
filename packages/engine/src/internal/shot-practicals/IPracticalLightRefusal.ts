/** A finding a practical light binding files at its turn in source order. */
export interface IPracticalLightRefusal {
  /** Path of the refused field or binding. */
  path: string;

  /** What the field or binding must satisfy. */
  expected: string;

  /** The refused value. */
  value: unknown;
}
