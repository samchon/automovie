/**
 * The ankle's lift above its standing height at the middle of the swing, hip
 * heights. The swing's middle, 80 % of the gait cycle, is the middle of Perry
 * and Burnfield's mid-swing (73 to 87 %), between initial swing's end (hip
 * flexed 15°, knee 60°) and mid-swing's end (hip 25°, knee 25°); read
 * linearly there, the hip is flexed 20° and the knee 42.5°. A thigh `a` at
 * hip flexion `h` and a shank `b` at `h - k` from vertical put the ankle `a
 * (1 - cos h) + b (1 - cos (h - k))` above its standing height. With the
 * thigh and the shank as shares of the hip height in Winter's segment table
 * (greater trochanter at 0.530, knee at 0.285 and ankle at 0.039 of stature;
 * Winter, Biomechanics and Motor Control of Human Movement, after Drillis and
 * Contini 1966), that is about 0.063 hip heights, some 6 cm at the reference
 * hip (`walkRoot.REFERENCE_HIP`). The toe's own clearance is bounded
 * separately (`walkFoot.CLEARANCE`).
 */
export const WALK_LIFT: number =
  ((0.53 - 0.285) * (1 - Math.cos((((15 + 25) / 2) * Math.PI) / 180)) +
    (0.285 - 0.039) *
      (1 - Math.cos((((15 + 25) / 2 - (60 + 25) / 2) * Math.PI) / 180))) /
  0.53;
