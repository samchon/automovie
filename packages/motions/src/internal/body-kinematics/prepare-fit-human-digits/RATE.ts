/**
 * The radial extension rate soft IK is derived for, degrees per metre: 5
 * degrees per millimetre, third acceptance line (`fitDigitToTarget`'s `rate`).
 * The target is eased only near full extension, with the distance traded away
 * left in the residual; a goal on a bone, a contact, is not eased.
 */
export const RATE: number = 5000;
