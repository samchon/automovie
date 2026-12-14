/** Read a sample's neighbouring cell reaches on one axis. */
export function reachSurfaceCell(
  step: number,
  first: boolean,
  last: boolean,
): [number, number] {
  const size: number = Math.abs(step);
  if (step === 0) return [Infinity, Infinity];
  const back: number = first ? Infinity : size;
  const ahead: number = last ? Infinity : size;
  return step > 0 ? [back, ahead] : [ahead, back];
}
