import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { AutoMovieHumanIrisColor } from "../face/AutoMovieHumanIrisColor";
import type { IAutoMovieHumanEyeAppearance } from "../face/IAutoMovieHumanEyeAppearance";
import type { IAutoMovieHumanIris } from "../face/IAutoMovieHumanIris";

/**
 * Constitutive pigmentation of the skin and the eyes.
 *
 * Skin colour is the layered absorption of melanin in the epidermis and
 * haemoglobin in the dermis, parameterised as volume fractions after the
 * spectral skin model of Donner and Jensen (2006, Eurographics Symposium on
 * Rendering, pp. 409-417). Regional variation such as lips, palms and soles is
 * the skin material's work, not a parameter.
 */
export interface IAutoMovieHumanPigmentation {
  /**
   * Epidermal melanin volume fraction, dimensionless. Measured melanosome
   * fractions are 0.013 to 0.063 in lightly, 0.11 to 0.16 in moderately and
   * 0.18 to 0.43 in darkly pigmented adults (Jacques 1998, "Skin Optics",
   * Oregon Medical Laser Center News).
   *
   * @minimum 0
   * @maximum 0.5
   */
  melanin: number;

  /**
   * Share of eumelanin in the epidermal melanin, the rest being pheomelanin,
   * dimensionless. Donner and Jensen illustrate 0.7.
   *
   * @minimum 0
   * @maximum 1
   */
  eumelaninShare: number;

  /**
   * Dermal haemoglobin volume fraction, dimensionless; the model range of
   * Donner and Jensen is about 0.001 to 0.1 and site maxima reach about 0.3.
   *
   * @minimum 0.001
   * @maximum 0.32
   */
  haemoglobin: number;

  /**
   * Thickness of the pigmented layer over the blood, millimetres; omitted, 0.06
   * (Jacques 1998). Palms, soles and lips follow from it.
   *
   * @minimum 0.01
   * @maximum 1
   */
  epidermisMm?: number;

  /**
   * Share of the blood that carries oxygen, dimensionless; omitted, 0.75 (Donner
   * and Jensen 2006). A low share turns lips and nails blue.
   *
   * @minimum 0
   * @maximum 1
   */
  oxygenation?: number;

  /** Colour of the irises, by a word or by its own colours. */
  iris: AutoMovieHumanIrisColor | IAutoMovieHumanIris;

  /** What each eye departs in from the usual one. An omitted side has the usual look. */
  eyes?: Partial<IAutoMovieHumanPair<IAutoMovieHumanEyeAppearance>>;
}
