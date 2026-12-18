/** A hockey skate's outer sizes, metres. */
export interface IIceSkateGeometry {
  /** The boot's and the ankle shell's width. */
  width: number;

  /** The boot's sole block height. */
  sole: number;

  /** The ankle shell's height. */
  collar: number;

  /** Each holder's height. */
  holder: number;

  /** The runner's height. */
  steel: number;

  /** The runner's thickness. */
  thickness: number;
}
