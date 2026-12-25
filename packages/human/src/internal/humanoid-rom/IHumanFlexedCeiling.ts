/**
 * How the range of one axis changes as the joint flexes: from the interval of that
 * axis at neutral flexion to `min` and `max` at `flexion` degrees, linearly, then
 * held. Extension keeps the neutral range.
 */
export interface IHumanFlexedCeiling {
  /** The flexion at which the range reaches `min` and `max`, degrees, above zero. */
  flexion: number;

  /** The greatest angle at and beyond that flexion, degrees. */
  max: number;

  /** The least angle there, degrees. Absent, that of the interval holds at every flexion. */
  min?: number;
}
