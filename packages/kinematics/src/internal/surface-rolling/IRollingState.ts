/** What a round surface has added to its movement since it began to touch, in radians and metres. */
export interface IRollingState {
  /** Turn about the axis about which its site rolls, with whole turns. */
  readonly turn: number;

  /** Turn in front of its attitude, x, y, z and w of a quaternion, where its site has no such axis. */
  readonly spin: readonly [x: number, y: number, z: number, w: number];

  /** Slip along `x` and `z` of the relation that is left. */
  readonly slip: readonly [x: number, z: number];
}
