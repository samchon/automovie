/*
 * Unrefracted elevation in degrees below which refraction is not applied: the
 * sun's apparent radius, 0.26667 degrees, plus the 0.5667-degree refraction at
 * the horizon (Reda and Andreas 2004, NREL/TP-560-34302, section 3.14).
 */
export const REFRACTION_FLOOR: number = -(0.26667 + 0.5667);
