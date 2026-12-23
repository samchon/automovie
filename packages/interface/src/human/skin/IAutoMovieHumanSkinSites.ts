/**
 * Share of a mark's full density on each named place of the skin.
 *
 * An omitted place takes none. No mark centres on the lips, the palms, the soles
 * or the lining of the mouth, whatever the shares are.
 */
export interface IAutoMovieHumanSkinSites {
  /**
   * Forehead between the brows and the hairline.
   *
   * @minimum 0
   * @maximum 1
   */
  forehead?: number;

  /**
   * Bridge, tip and wings of the nose.
   *
   * @minimum 0
   * @maximum 1
   */
  nose?: number;

  /**
   * Cheeks, temples, lids and the sides of the jaw.
   *
   * @minimum 0
   * @maximum 1
   */
  cheeks?: number;

  /**
   * Skin round the mouth and the chin.
   *
   * @minimum 0
   * @maximum 1
   */
  perioral?: number;

  /**
   * Head outside the face, with the ears and the skin under the hair.
   *
   * @minimum 0
   * @maximum 1
   */
  scalp?: number;

  /**
   * Neck and throat.
   *
   * @minimum 0
   * @maximum 1
   */
  neck?: number;

  /**
   * Front of the chest and of the shoulders.
   *
   * @minimum 0
   * @maximum 1
   */
  chest?: number;

  /**
   * Back of the trunk, from the shoulders to the buttocks.
   *
   * @minimum 0
   * @maximum 1
   */
  back?: number;

  /**
   * Front of the trunk below the chest.
   *
   * @minimum 0
   * @maximum 1
   */
  abdomen?: number;

  /**
   * Arms from the shoulder joint to the wrist.
   *
   * @minimum 0
   * @maximum 1
   */
  arms?: number;

  /**
   * Backs of the hands and fingers.
   *
   * @minimum 0
   * @maximum 1
   */
  hands?: number;

  /**
   * Legs from the hip joint to the ankle.
   *
   * @minimum 0
   * @maximum 1
   */
  legs?: number;

  /**
   * Tops of the feet and toes.
   *
   * @minimum 0
   * @maximum 1
   */
  feet?: number;
}
