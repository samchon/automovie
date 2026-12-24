import { readClipRow } from "../clip-fitting/readClipRow";
import type { ICoordinateRule } from "./ICoordinateRule";

/** Give every coordinate that follows others its value. The rules stand behind those that they read. */
export function setCoordinates(rules: readonly ICoordinateRule[], values: Float64Array): void {
  for (const { coordinate, leaders, factors, constant, rows } of rules)
    values[coordinate] = rows !== null
      ? readClipRow(rows, 2, values[leaders[0]!]!, 1)
      : leaders.reduce((sum, leader, index) => sum + factors[index]! * values[leader]!, constant);
}
