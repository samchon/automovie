/** What `limitTruePeak` applied and accepted. */
export interface ILimitTruePeakResult {
  /** The smallest gain any pass applied to a frame, in dB. */
  gainDb: number;

  /** The accepted master true peak, a linear amplitude. */
  peak: number;
}
