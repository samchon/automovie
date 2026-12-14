/**
 * Read the projected object row of the time an actor sample admitted, after
 * its range check.
 */
export type ObjectRowReader = (t: number) => readonly (number[] | undefined)[];
