/** Find the greatest change of a table's follower for one unit of its leader, without a sign. */
export function steepestRow(rows: Float64Array): number {
  let most: number = 0;
  for (let row: number = 2; row < rows.length; row += 2)
    most = Math.max(most, Math.abs((rows[row + 1]! - rows[row - 1]!) / (rows[row]! - rows[row - 2]!)));
  return most;
}
