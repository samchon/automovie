/** The travel of each named joint at a film second, in the joint's own unit. */
export type DriveTravels = (second: number) => Readonly<Record<string, number>>;
