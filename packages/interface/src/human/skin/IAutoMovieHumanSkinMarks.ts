import type { IAutoMovieHumanOwnSkinMark } from "./IAutoMovieHumanOwnSkinMark";
import type { IAutoMovieHumanSkinMark } from "./IAutoMovieHumanSkinMark";

/**
 * Marks and uneven colour of the skin, by kind. An omitted kind is absent.
 *
 * These are controls of appearance, not diagnoses.
 */
export interface IAutoMovieHumanSkinMarks {
  /** Small light brown spots of sun-exposed skin. */
  freckle?: IAutoMovieHumanSkinMark;

  /** Larger flat brown spots of age and sun. */
  lentigo?: IAutoMovieHumanSkinMark;

  /** Moles and beauty marks. */
  mole?: IAutoMovieHumanSkinMark;

  /** Red inflamed spots of acne, drawn as colour without relief. */
  blemish?: IAutoMovieHumanSkinMark;

  /** Pits that acne left. */
  scar?: IAutoMovieHumanSkinMark;

  /** Small bright red spots of widened vessels. */
  angioma?: IAutoMovieHumanSkinMark;

  /** Flat even light brown birthmarks. */
  cafeAuLait?: IAutoMovieHumanSkinMark;

  /** Flat red to purple birthmarks. */
  portWine?: IAutoMovieHumanSkinMark;

  /** Patches that lost their pigment. */
  vitiligo?: IAutoMovieHumanSkinMark;

  /** Soft brown patches of the face. */
  melasma?: IAutoMovieHumanSkinMark;

  /** Blotchy redness of uneven blood flow. */
  mottling?: IAutoMovieHumanSkinMark;

  /** Kinds that no word above names. The place in the list belongs to a kind's pattern. */
  own?: readonly IAutoMovieHumanOwnSkinMark[];
}
