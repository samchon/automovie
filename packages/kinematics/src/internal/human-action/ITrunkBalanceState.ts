/** Planted peak candidate in the entry frame, with sagittal shift in metres. */
export interface ITrunkBalanceState {
  readonly angleDeg: number;
  readonly twistDeg?: number;
  readonly share: "hips" | "spine" | "rhythm";
  readonly shiftZ: number;
  readonly kneeDeg: number;
  readonly ankleDeg: number;
  readonly bendDeg?: number;
}
