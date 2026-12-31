/** Tell whether all corners of one feature are corners of another, three numbers each. */
export function holdsCorners(corners: readonly number[], own: readonly number[]): boolean {
  for (let at: number = 0; at < own.length; at += 3) {
    let isFound: boolean = false;
    for (let to: number = 0; to < corners.length && !isFound; to += 3)
      isFound = own[at] === corners[to] && own[at + 1] === corners[to + 1] && own[at + 2] === corners[to + 2];
    if (!isFound) return false;
  }
  return true;
}
