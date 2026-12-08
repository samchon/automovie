/**
 * A path frame's acceleration and braking when it states none, metres per
 * second squared: a pedestrian's normal desired speed over the relaxation
 * time of the social force model, 1.34 m/s over 0.5 s (Helbing and Molnar
 * 1995, Phys Rev E 51:4282), the initial rate of its driving term from rest.
 */
export const ACCELERATION: number = 1.34 / 0.5;
