
import { orient } from "../engineLoftSectionBoundary/orient";
import type { IAutoMovieFamily } from "../../../geometry/construction/IAutoMovieFamily";

/** Reflect a whole endpoint family once, including station derivative signs. */
export function orientFamily(
  field: IAutoMovieFamily,
  sign: 1 | -1,
): IAutoMovieFamily {
  if (field.kind === "native")
    return { kind: "native", inputs: orient(field.inputs, sign) };
  if (sign === 1) return structuredClone(field);
  const n: number = field.order;
  const rows: number[][] = field.rows.map(
    (row: number[], derivative: number): number[] => {
      const values: number[] = new Array<number>(2 * n);
      const stationSign: number = derivative === 1 ? -1 : 1;
      for (let q: number = 0; q < n; q++) {
        const reversed: number = (n - q) % n;
        values[q] = stationSign * row[reversed]!;
        values[n + q] = -stationSign * row[n + reversed]!;
      }
      return values;
    },
  );
  return { kind: "basis", order: n, rows: [rows[0]!, rows[1]!, rows[2]!] };
}
