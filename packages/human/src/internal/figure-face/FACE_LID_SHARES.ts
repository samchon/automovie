/**
 * Share of the opening between the lids that each weight of the face closes at 1, in the order in
 * which they take it.
 *
 * ESTIMATE of the drawn face: a lifted cheek covers half the eye, a hanging and a tightened lid a
 * little more, and only a blink closes it.
 */
export const FACE_LID_SHARES = {
  eyeBlink: 1,
  eyeSquint: 0.65,
  eyeDroop: 0.6,
  cheekSquint: 0.5,
} as const;
