/**
 * Each road wheel's spin knob.
 */
export const CAR_WHEEL_SPINS: Readonly<
  Record<
    "front-left" | "front-right" | "rear-left" | "rear-right",
    "frontLeftSpin" | "frontRightSpin" | "rearLeftSpin" | "rearRightSpin"
  >
> = {
  "front-left": "frontLeftSpin",
  "front-right": "frontRightSpin",
  "rear-left": "rearLeftSpin",
  "rear-right": "rearRightSpin",
};
