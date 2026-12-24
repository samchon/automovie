/** The sizes of a closed receiver's breech block and ejection port, metres. */
export interface ILongGunLockSizesBreech {
  /** The block's radius, which is also half the channel it runs in. */
  radius: number;

  /** The port's length behind the barrel, and the block's stroke that opens it. */
  port: number;

  /** The block's length behind the port. */
  body: number;
}
