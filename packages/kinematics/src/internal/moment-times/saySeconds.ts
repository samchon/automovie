/** Seconds as a finding writes them. */
export function saySeconds(seconds: number): string {
  return `${Number(seconds.toPrecision(6))} s`;
}
