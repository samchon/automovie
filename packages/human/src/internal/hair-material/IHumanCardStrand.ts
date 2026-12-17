/** One strand painted on a hair card, in shares of the card's tile. */
export interface IHumanCardStrand {
  /** Centre across the tile at the root. */
  readonly offset: number;

  /** Centre across the tile its clump gathers toward. */
  readonly target: number;

  /** Half width of the strand. */
  readonly width: number;

  /** Where the strand starts along the card. */
  readonly root: number;

  /** Where the strand ends along the card. */
  readonly tip: number;

  /** Side amplitude of its wave. */
  readonly amplitude: number;

  /** Phase of its wave at the root, radians. */
  readonly phase: number;

  /** Radians of its wave along the whole card. */
  readonly wave: number;

  /** Linear reflectance factor of the strand. */
  readonly shade: number;

  /** Height in the card's stack, zero at the back and one in front. */
  readonly depth: number;

  /** Uniform draw in zero to one, white below a mixture's white share. */
  readonly pigment: number;

  /** Factor on the linear colour of the strand where it is pigmented. */
  readonly tone: number;
}
