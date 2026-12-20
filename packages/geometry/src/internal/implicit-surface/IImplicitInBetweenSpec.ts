/** Angle domain and stopping budget of one adaptive in-between bake. */
export interface IImplicitInBetweenSpec {
  readonly from: number;
  readonly to: number;
  readonly tolerance: number;
  readonly limit: number;
}
