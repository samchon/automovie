/**
 * A coordinate the fit varies: where it starts, its range, the span its change
 * and the box are measured in, the change's weight and the differences' step.
 */
export interface ICoordinate {
  start: number;
  min: number;
  max: number;
  span: number;
  weight: number;
  step: number;
}
