/** Wrap an angle into (-pi, pi]. */
export function wrapJointChartAngle(angle: number): number {
  const turn: number = 2 * Math.PI;
  const value: number = angle - turn * Math.round(angle / turn);
  return value <= -Math.PI ? value + turn : value;
}
