/**
 * Head, face, jaw and auricle priors with source-specific dimensional scales
 * and anatomical placement conventions.
 *
 * The interface package owns these declarations; AutoMovieHumanHeadPrior in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanHeadPrior {
  /** The face's named features. */
  export interface IFace {
    /**
     * Nose profile along the dorsum: fractions from the tip (0) to the nasion
     * (1).
     */
    profileKnots: readonly number[];

    /** Share of the tip's height at each fraction. */
    profile: readonly number[];

    /** Half-width of the dorsum per half nose width, by the same fractions. */
    dorsum: readonly number[];

    /**
     * Tip's ball: half-heights below and above in nose heights, half-width in
     * half nose widths.
     */
    tipBall: readonly number[];

    /**
     * Alar lobules: height, reach in half nose widths, centre above the
     * subnasale in spans of nasion to tip, half-heights above and below
     * likewise, half-width in half nose widths. Reach and half-width put the
     * lobule's fall at the nose's width, so the width input is where it ends. A
     * crest's radius is the square of the half-height over twice the height, so
     * the lower half-height keeps the alar rim round.
     */
    ala: readonly number[];

    /**
     * The nose's base, which trims it from below: its rise under the alar rims,
     * in spans of nasion to tip.
     */
    underside: readonly number[];

    /**
     * Nasolabial angle, degrees, and its change per unit of the
     * masculine-feminine control, from about 97 in men to 105 in women. The
     * columella rises over the horizontal by its difference from a right angle
     * less the upper lip's forward lean, which the profile's landmarks give.
     */
    nasolabial: readonly number[];

    /** Lips' rest gap per mouth opening. */
    gape: number;

    /** Jaw joint's fullness per laterotrusion. */
    joint: number;

    /** Philtrum's depth and half-width. */
    philtrum: readonly number[];

    /** Lid margin's centre behind the nasion's skin. */
    eyeRecess: number;

    /**
     * Lower to upper lid distance ratio at the pupil, MRD2 divided by MRD1.
     *
     * @exclusiveMinimum 0
     */
    marginRatio: number;

    /** Globe radius, millimetres. */
    radius: number;

    /**
     * Lid margin's harmonics 1 to 3 per coordinate, `[a1, b1, a2, b2, a3, b3]`:
     * x in millimetres, y per half the fissure height, z per half its length.
     */
    margin: readonly (readonly number[])[];

    /** Margin's centre ahead of the globe's. */
    marginForward: number;

    /** Nostril's half-length and half-width at its middle, per half nose width. */
    nostrilSize: readonly number[];

    /**
     * Nostril centre in the base: forward in tip leads, out in half nose
     * widths.
     */
    nostrilCentre: readonly number[];

    /** Angle of the nostril's length from the sagittal plane, degrees. */
    nostrilSweep: number;
  }

  /** The whole prior. */
  export interface IPrior {
    /** Input ratios. */
    ratios: IRatios;

    /** Midline profile. */
    profile: IProfile;

    /** The face's frame beside the midline. */
    frame: IFrame;

    /** Face features. */
    face: IFace;

    /** The jaw. */
    mandible: IMandible;
  }

  /** Ratios from public inputs to places the inputs do not define. */
  export interface IRatios {
    /**
     * Menton above the neck ring, per neck length. The neck length is a path,
     * not a landmark difference, so this places the head on it. Observed.
     */
    neck: number;

    /**
     * Skull centre (midway from glabella to opisthocranion) ahead of the neck
     * ring's centre, per neck radius. Observed.
     */
    forward: number;
  }

  /** The midline profile's landmarks, relative to glabella and face height. */
  export interface IProfile {
    /**
     * Face height the published millimetres below are scaled from: the 3D
     * Facial Norms' adult women's n-gn, 118.6 mm (Weinberg 2016).
     */
    unit: number;

    /**
     * Glabella above nasion, per face height. Observed on the four references:
     * 0.08 to 0.17.
     */
    glabella: number;

    /**
     * Nasion behind glabella, millimetres. Observed on the four references: 1.3
     * to 2.7.
     */
    nasion: number;

    /**
     * Subnasale ahead of the glabella's vertical, millimetres: Legan and
     * Burstone 1980, 6 (3).
     */
    subnasale: number;

    /**
     * Soft-tissue pogonion ahead of the glabella's vertical, millimetres: Legan
     * and Burstone 1980, 0 (4).
     */
    pogonion: number;

    /**
     * Clinical perpendicular peak-protrusion norms from Sn-Pg', mm (Legan and
     * Burstone 1980: 3 (1), 2 (1)); section relief reuses them as explicit
     * shape priors, not achieved personal peaks or border directions.
     */
    lips: IProfileLips;

    /**
     * Sublabiale behind the li-pg line, millimetres: Legan and Burstone 1980's
     * mentolabial sulcus, 4 (2).
     */
    sulcus: number;

    /**
     * Subnasale to stomion over subnasale to menton. Legan and Burstone's
     * vertical lip-chin ratio Sn-Stms / Stmi-Me = 0.5 with the lips closed puts
     * the stomion a third of the way down; the 3D Facial Norms' sn-sto over
     * sn-gn, 20.5 / 66.4 = 0.31 in women and 22.7 / 73.1 = 0.31 in men,
     * agrees.
     */
    lip: number;

    /**
     * Pogonion above menton, per stomion to menton: a construction choice, the
     * chin's turn spans its lower third.
     */
    chin: number;

    /**
     * Nasion to pronasale per nasion to subnasale: the 3D Facial Norms' bridge
     * length over nasal height, 47.4 / 54.7 = 0.867 in women and 49.9 / 56.6 =
     * 0.882 in men.
     */
    bridge: number;
  }

  /**
   * Clinical lip peak-protrusion priors perpendicular to the Sn-Pg' line, in
   * millimetres: Legan and Burstone 1980.
   */
  export interface IProfileLips {
    /** Upper lip's clinical peak-protrusion prior, millimetres. */
    upper: number;
    /** Lower lip's clinical peak-protrusion prior, millimetres. */
    lower: number;
  }

  /** The face's frame beside the midline, per its own measures. */
  export interface IFrame {
    /**
     * Upper facial depth t-n per head length: the 3D Facial Norms' 118.9 /
     * 187.3 = 0.635 in women, 126.7 / 198.3 = 0.639 in men.
     */
    tragion: number;

    /**
     * Tragion below the fissures' centre, per face height: the Frankfort plane
     * passes orbitale, about 10 mm under the fissure's centre, and porion, a
     * few millimetres under tragion. Construction reasoning, to be read on the
     * reference ear sections.
     */
    tragionDrop: number;

    /**
     * Cranial base width t-t over maximum cranial width eu-eu: 139.0 / 145.8 =
     * 0.953 in women, 147.9 / 152.3 = 0.971 in men (3D Facial Norms).
     */
    base: number;

    /**
     * Zygion below the fissures' centre, per face height: the arch runs at
     * about the Frankfort level. Construction reasoning, to be read on the
     * reference sections.
     */
    zygion: number;

    /**
     * Zygion's place from tragion toward nasion, as a share of their depth
     * apart: the arch's most lateral point lies on its posterior half.
     * Construction reasoning.
     */
    arch: number;

    /**
     * Frontotemporale behind glabella, per head length: the temporal crest
     * above the lateral orbital rim. Construction reasoning.
     */
    frontal: number;

    /**
     * Exponent of the face's plan: from the midline to the widest place the
     * face's half width follows a super-ellipse of this exponent. Observed at
     * the zygomatic level on the four references: 2.4 to 2.6.
     */
    plan: number;
  }

  /**
   * The angles that place the gonion: the mandibular plane through the menton
   * turns up at the gonial angle into the ramus's posterior border.
   */
  export interface IMandible {
    /**
     * Mandibular plane's rise toward the back, degrees, and per unit of the
     * masculine-feminine control.
     */
    plane: readonly number[];

    /** Gonial angle, degrees, and per unit of the masculine-feminine control. */
    angle: readonly number[];
  }
}
