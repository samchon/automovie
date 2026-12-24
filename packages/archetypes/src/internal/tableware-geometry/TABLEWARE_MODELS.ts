import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";

/**
 * Whole round-plate and platter measurements. Each row keeps one model's
 * dimensions with its recorded mass. IKEA states only the weight of the package,
 * so `sidePlate`, `dinnerPlate` and `serving27` weigh a little more here than
 * out of it.
 *
 * @see https://www.ikea.com/gb/en/p/ikea-365-side-plate-white-90621364/
 * @see https://www.ikea.com/gb/en/p/ikea-365-plate-white-70258949
 * @see https://www.ikea.com/gb/en/p/ikea-365-serving-plate-white-70607364
 * @see https://www.rosenthal.de/en-gb/plate-27-cm-flat/44020-640202-10867.html
 * @see https://thomas-porzellan.de/de-at/speiseteller-27-cm/10850-800001-10227.html
 * @see https://thomas-porzellan.de/fr-fr/plat-34-cm/11900-800001-12734.html
 * @see https://www.rosenthal.de/en-gb/platter-33-cm/10480-408684-12733.html
 */
export const TABLEWARE_MODELS: Readonly<{
  [K in AutoMovieArchetypeTableware.Kind]?: Readonly<
    Record<
      Exclude<AutoMovieArchetypeTableware.IKindModels[K], "specimen">,
      AutoMovieArchetypeTableware.Figures
    >
  >;
}> = {
  plate: {
    sidePlate: { diameter: 0.2, height: 0.02, mass: 0.41 },
    dinnerPlate: { diameter: 0.27, height: 0.03, mass: 0.77 },
    joyn27: { diameter: 0.27, height: 0.025, mass: 0.71 },
    sunnyDay27: { diameter: 0.27, height: 0.028, mass: 0.59 },
  },
  platter: {
    serving27: { length: 0.27, width: 0.15, height: 0.03, mass: 0.52 },
    loft34: { length: 0.338, width: 0.24, height: 0.031, mass: 0.965 },
    midas33: { length: 0.332, width: 0.212, height: 0.038, mass: 0.78 },
  },
};
