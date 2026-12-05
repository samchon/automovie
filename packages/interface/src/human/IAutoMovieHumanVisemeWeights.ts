/**
 * Blend weights of the 15 standard visemes, each from 0 (absent) to 1 (full
 * mouth shape), named as in the Meta (Oculus) Lipsync viseme reference, which
 * follows the MPEG-4 viseme set. Omitted visemes weigh 0; weights are not
 * required to sum to 1.
 *
 * `AutoMovieHumanMouthExpression` maps each viseme onto lip units, tongue
 * controls and a jaw opening by the articulation of its sounds (Ladefoged and
 * Johnson, A Course in Phonetics), and sums them by weight.
 */
export interface IAutoMovieHumanVisemeWeights {
  /**
   * Silence, the closed resting mouth.
   *
   * Accepted range [0, 1].
   */
  sil?: number;

  /**
   * P, b, m: lips pressed together ("put", "bat", "mat").
   *
   * Accepted range [0, 1].
   */
  PP?: number;

  /**
   * F, v: lower lip against the upper teeth ("fat", "vat").
   *
   * Accepted range [0, 1].
   */
  FF?: number;

  /**
   * Th: tongue tip between the teeth ("think", "that").
   *
   * Accepted range [0, 1].
   */
  TH?: number;

  /**
   * T, d: tongue tip on the alveolar ridge ("tip", "doll").
   *
   * Accepted range [0, 1].
   */
  DD?: number;

  /**
   * K, g: tongue dorsum against the soft palate ("call", "gas").
   *
   * Accepted range [0, 1].
   */
  kk?: number;

  /**
   * Ch, j, sh: rounded, protruded lips ("chair", "join", "she").
   *
   * Accepted range [0, 1].
   */
  CH?: number;

  /**
   * S, z: teeth nearly closed ("sir", "zeal").
   *
   * Accepted range [0, 1].
   */
  SS?: number;

  /**
   * N, l: tongue tip up, mouth slightly open ("lot", "not").
   *
   * Accepted range [0, 1].
   */
  nn?: number;

  /**
   * R ("red").
   *
   * Accepted range [0, 1].
   */
  RR?: number;

  /**
   * Open vowel as in "car".
   *
   * Accepted range [0, 1].
   */
  aa?: number;

  /**
   * Vowel as in "bed".
   *
   * Accepted range [0, 1].
   */
  E?: number;

  /**
   * Vowel as in "tip".
   *
   * Accepted range [0, 1].
   */
  I?: number;

  /**
   * Rounded vowel as in "toe".
   *
   * Accepted range [0, 1].
   */
  O?: number;

  /**
   * Close rounded vowel as in "book".
   *
   * Accepted range [0, 1].
   */
  U?: number;
}
