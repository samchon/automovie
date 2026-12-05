/** An unsigned distance and its monotone event clock. */
export interface IPreparedVehicleRollDistance {
  at(t: number): number;
  rate(t: number): number;
  when(length: number): number;
}
