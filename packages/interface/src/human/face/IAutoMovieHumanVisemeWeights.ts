/**
 * Blend weights of the 15 standard visemes, each from 0 (absent) to 1 (full
 * mouth shape), named as in the Meta (Oculus) Lipsync viseme reference, which
 * follows the MPEG-4 viseme set. Omitted visemes weigh 0; weights are not
 * required to sum to 1.
 *
 * The generator maps each viseme onto lip units, tongue
 * controls and a jaw opening by the articulation of its sounds (Ladefoged and
 * Johnson, A Course in Phonetics), and sums them by weight.
 */
export interface IAutoMovieHumanVisemeWeights {
  /**
   * Silence, the closed resting mouth.
   *
   * @minimum 0
   * @maximum 1
   */
  sil?: number;

  /**
   * P, b, m: lips pressed together ("put", "bat", "mat").
   *
   * @minimum 0
   * @maximum 1
   */
  PP?: number;

  /**
   * F, v: lower lip against the upper teeth ("fat", "vat").
   *
   * @minimum 0
   * @maximum 1
   */
  FF?: number;

  /**
   * Th: tongue tip between the teeth ("think", "that").
   *
   * @minimum 0
   * @maximum 1
   */
  TH?: number;

  /**
   * T, d: tongue tip on the alveolar ridge ("tip", "doll").
   *
   * @minimum 0
   * @maximum 1
   */
  DD?: number;

  /**
   * K, g: tongue dorsum against the soft palate ("call", "gas").
   *
   * @minimum 0
   * @maximum 1
   */
  kk?: number;

  /**
   * Ch, j, sh: rounded, protruded lips ("chair", "join", "she").
   *
   * @minimum 0
   * @maximum 1
   */
  CH?: number;

  /**
   * S, z: teeth nearly closed ("sir", "zeal").
   *
   * @minimum 0
   * @maximum 1
   */
  SS?: number;

  /**
   * N, l: tongue tip up, mouth slightly open ("lot", "not").
   *
   * @minimum 0
   * @maximum 1
   */
  nn?: number;

  /**
   * R ("red").
   *
   * @minimum 0
   * @maximum 1
   */
  RR?: number;

  /**
   * Open vowel as in "car".
   *
   * @minimum 0
   * @maximum 1
   */
  aa?: number;

  /**
   * Vowel as in "bed".
   *
   * @minimum 0
   * @maximum 1
   */
  E?: number;

  /**
   * Vowel as in "tip".
   *
   * @minimum 0
   * @maximum 1
   */
  I?: number;

  /**
   * Rounded vowel as in "toe".
   *
   * @minimum 0
   * @maximum 1
   */
  O?: number;

  /**
   * Close rounded vowel as in "book".
   *
   * @minimum 0
   * @maximum 1
   */
  U?: number;
}
