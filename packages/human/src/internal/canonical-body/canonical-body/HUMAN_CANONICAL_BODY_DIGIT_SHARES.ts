/**
 * Each finger's and the thumb's phalanx radius as a share of the hand's
 * girth radius (hand circumference over the metacarpal heads / 2 pi), by
 * bone. Read on the f1 reference's skin: each phalanx's girth on the plane
 * square to its bone at its middle (the proximal phalanx at 0.65 of its
 * length, past the webs), over f1's hand circumference of 184 mm (29.29 mm
 * radius). Ratios to the index finger at the same joint are 1.01 to 1.03
 * (middle), 0.94 to 0.96 (ring) and 0.84 to 0.87 (little), as the Greiner
 * 1991 database's joint breadths run (about 1.00, 0.93 and 0.82 to 0.85).
 * The thumb's metacarpal takes its proximal phalanx's share: its own
 * section runs through the thenar. One person's values, provisional
 * (#3205). Every finger at the stature girth (0.03 of stature, 8.38 mm on
 * f1) made the little finger as thick as the thumb, and a die held by the
 * ring and little fingers met the little finger's proximal phalanx before
 * its pad.
 */
export const HUMAN_CANONICAL_BODY_DIGIT_SHARES: Readonly<Record<string, number>> = {
  ThumbMetacarpal: 0.301,
  ThumbProximal: 0.301,
  ThumbDistal: 0.254,
  IndexProximal: 0.305,
  IndexIntermediate: 0.26,
  IndexDistal: 0.201,
  MiddleProximal: 0.308,
  MiddleIntermediate: 0.265,
  MiddleDistal: 0.207,
  RingProximal: 0.292,
  RingIntermediate: 0.251,
  RingDistal: 0.188,
  LittleProximal: 0.256,
  LittleIntermediate: 0.225,
  LittleDistal: 0.175,
};
