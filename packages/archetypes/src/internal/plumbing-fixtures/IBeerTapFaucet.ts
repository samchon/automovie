/** A beer faucet's sizes, metres. */
export interface IBeerTapFaucet {
  /** The body's length from the shank's face. */
  length: number;
  /** The spout's reach out from the shank's face. */
  spout: number;
  /** The spout tip's drop under the shank's centre. */
  drop: number;
  /** The lever stud top's rise over the spout's tip. */
  stud: number;
}
