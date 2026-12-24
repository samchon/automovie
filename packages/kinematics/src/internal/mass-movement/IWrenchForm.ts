/**
 * A number over a piece as a sum over what is unknown of its movement.
 *
 * The first eight polynomials of the seconds stand before the place and the speed at the
 * begin and the accelerations at the begin and at the end, along x and then along z. The
 * ninth stands alone.
 */
export type IWrenchForm = readonly (readonly number[])[];
