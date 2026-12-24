/**
 * State of a mass along one level axis at a second of a piece, as sums over its place and
 * speed at the begin and the press points at both ends.
 */
export interface IMassStep {
  /** Four factors of the place, metres. */
  readonly place: readonly number[];

  /** Four factors of the speed, metres per second. */
  readonly speed: readonly number[];

  /** What the forces from outside add to the place, along x and z. */
  readonly placed: readonly [x: number, z: number];

  /** What they add to the speed. */
  readonly sped: readonly [x: number, z: number];
}
