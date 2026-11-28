import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";
import type { tags } from "typia";

/**
 * Typia admission/schema metadata for IAutoMovieHumanVisemeWeights. The
 * canonical shape belongs to interface; this refinement adds its existing
 * ranges and nested schema metadata. Import this schema type when generating
 * validators or schemas: the plain canonical type intentionally carries no
 * typia dependency.
 */
export type IAutoMovieHumanVisemeWeightsSchema =
  IAutoMovieHumanVisemeWeights & {
    /** Silence, the closed resting mouth. */
    sil?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** P, b, m: lips pressed together ("put", "bat", "mat"). */
    PP?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** F, v: lower lip against the upper teeth ("fat", "vat"). */
    FF?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Th: tongue tip between the teeth ("think", "that"). */
    TH?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** T, d: tongue tip on the alveolar ridge ("tip", "doll"). */
    DD?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** K, g: tongue dorsum against the soft palate ("call", "gas"). */
    kk?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Ch, j, sh: rounded, protruded lips ("chair", "join", "she"). */
    CH?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** S, z: teeth nearly closed ("sir", "zeal"). */
    SS?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** N, l: tongue tip up, mouth slightly open ("lot", "not"). */
    nn?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** R ("red"). */
    RR?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Open vowel as in "car". */
    aa?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Vowel as in "bed". */
    E?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Vowel as in "tip". */
    I?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Rounded vowel as in "toe". */
    O?: number & tags.Minimum<0> & tags.Maximum<1>;

    /** Close rounded vowel as in "book". */
    U?: number & tags.Minimum<0> & tags.Maximum<1>;
  };
