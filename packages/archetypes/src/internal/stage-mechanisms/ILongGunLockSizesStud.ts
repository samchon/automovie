/**
 * The sizes of the stud on a musket's barrel that a socket bayonet's slot takes,
 * and of the bayonet's way there, metres.
 */
export interface ILongGunLockSizesStud {
  /** Its middle behind the muzzle. */
  back: number;

  /** Its width across the barrel. */
  width: number;

  /** Its height over the barrel. */
  height: number;

  /** Its length along the barrel. */
  length: number;

  /** How far ahead of the muzzle the bayonet starts its slide; more than its socket. */
  approach: number;
}
