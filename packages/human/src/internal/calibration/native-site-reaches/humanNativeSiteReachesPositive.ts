/** Refuses a non-positive site reach `x`, naming it `what`. */
export function humanNativeSiteReachesPositive(what: string, x: number): void {
  if (x <= 0) throw new Error("site reaches: " + what + " must be positive");
}
