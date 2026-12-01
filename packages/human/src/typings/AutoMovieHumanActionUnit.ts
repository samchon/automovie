/**
 * Serialized names for facial action units.
 *
 * Set `unit` in an `IAutoMovieHumanActionUnitActivation`. Intensity and
 * anatomical side are separate fields. The FACS numbers identify visible
 * actions. The cartoon face draws its supported subset and reports other
 * nonzero requests.
 */
export namespace AutoMovieHumanActionUnit {
  /** AU1 lifts the medial brow. */
  export const InnerBrowRaiser: "innerBrowRaiser" =
    "innerBrowRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU2 lifts the lateral brow. */
  export const OuterBrowRaiser: "outerBrowRaiser" =
    "outerBrowRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU4 lowers the brows and draws them together. */
  export const BrowLowerer: "browLowerer" =
    "browLowerer" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU5 raises the upper eyelid. */
  export const UpperLidRaiser: "upperLidRaiser" =
    "upperLidRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU6 raises the cheek toward the eye. */
  export const CheekRaiser: "cheekRaiser" =
    "cheekRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU7 tightens the eyelids. */
  export const LidTightener: "lidTightener" =
    "lidTightener" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU9 wrinkles the nose. */
  export const NoseWrinkler: "noseWrinkler" =
    "noseWrinkler" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU10 raises the upper lip. */
  export const UpperLipRaiser: "upperLipRaiser" =
    "upperLipRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU11 deepens the nasolabial furrow. */
  export const NasolabialDeepener: "nasolabialDeepener" =
    "nasolabialDeepener" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU12 draws the mouth corner upward and back. */
  export const LipCornerPuller: "lipCornerPuller" =
    "lipCornerPuller" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU13 lifts the mouth corner sharply. */
  export const SharpLipPuller: "sharpLipPuller" =
    "sharpLipPuller" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU14 draws the mouth corner inward to form a dimple. */
  export const Dimpler: "dimpler" =
    "dimpler" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU15 lowers the mouth corner. */
  export const LipCornerDepressor: "lipCornerDepressor" =
    "lipCornerDepressor" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU16 lowers the lower lip. */
  export const LowerLipDepressor: "lowerLipDepressor" =
    "lowerLipDepressor" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU17 lifts the chin skin and lower lip. */
  export const ChinRaiser: "chinRaiser" =
    "chinRaiser" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU18 gathers the lips and pushes them forward. */
  export const LipPucker: "lipPucker" =
    "lipPucker" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU20 stretches the mouth corner sideways. */
  export const LipStretcher: "lipStretcher" =
    "lipStretcher" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU21 tightens the neck. */
  export const NeckTightener: "neckTightener" =
    "neckTightener" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU22 forms an outward lip funnel. */
  export const LipFunneler: "lipFunneler" =
    "lipFunneler" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU23 narrows and tightens the lips. */
  export const LipTightener: "lipTightener" =
    "lipTightener" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU24 presses the lips together. */
  export const LipPressor: "lipPressor" =
    "lipPressor" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU25 parts the lips. */
  export const LipsPart: "lipsPart" =
    "lipsPart" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU26 lowers the jaw to open the mouth. */
  export const JawDrop: "jawDrop" =
    "jawDrop" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU27 opens the mouth wide. */
  export const MouthStretch: "mouthStretch" =
    "mouthStretch" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU28 draws the lips inward over the teeth. */
  export const LipSuck: "lipSuck" =
    "lipSuck" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU38 flares the nostrils. */
  export const NostrilDilator: "nostrilDilator" =
    "nostrilDilator" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU39 narrows the nostrils. */
  export const NostrilCompressor: "nostrilCompressor" =
    "nostrilCompressor" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU41 lets the upper eyelid droop. */
  export const LidDroop: "lidDroop" =
    "lidDroop" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
  /** AU43 closes the eye on the selected side. */
  export const EyesClosed: "eyesClosed" =
    "eyesClosed" satisfies import("@automovie/interface").AutoMovieHumanActionUnit;
}
