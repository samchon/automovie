/**
 * Relief of the lips at a place of `placeHumanLips`: the height over the smooth lip in
 * metres, negative in a furrow, and how much deeper the colour is than on average.
 */
export type IHumanLipRelief = (
  across: number,
  place: number,
) => readonly [height: number, pigment: number];
