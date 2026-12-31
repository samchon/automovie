export namespace AutoMovieArchetypeCarriage {
  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 500,
    poleLength: 2.8,
    floorHeight: 0.55,
    seatHeight: 0.95,
    boxHeight: 1.6,
    doorWidth: 0.6,
    doorHeight: 1.2,
    lineGripHeight: 1.84,
    lineGripAhead: 0.525,
    lineGripSpacing: 0.2,
    measurements: { peters: { wheelbase: 2.4 } },
  } as const;
}
