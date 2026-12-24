import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanFace } from "../face/IAutoMovieHumanFace";
import type { IAutoMovieHumanEar } from "./IAutoMovieHumanEar";

/**
 * The cranial vault and the frame of the face.
 *
 * Vault shape is a parameter of its own, the cephalic index, because it is not
 * implied by sex or face size: means derived from published lengths and
 * breadths differ by population (about 77 in US adults of European ancestry,
 * Weinberg et al. 2016; about 85 in Chinese workers, Du et al. 2008, Ann Occup
 * Hyg 52(8):773-782) and Chinese children measured on CT range from 73.5 to
 * 105.7 (Liang et al. 2024, BMC Pediatr 24:685). Head breadth follows from
 * length and index, so the document cannot state a breadth that contradicts
 * them.
 */
export interface IAutoMovieHumanHeadIdentity {
  /**
   * Head length: glabella to opisthocranion, the longest midline length of the
   * vault, millimetres.
   *
   * @minimum 80
   * @maximum 260
   */
  length: number;

  /**
   * Cephalic index: maximum head breadth (eurion to eurion) over head length,
   * times 100, dimensionless.
   *
   * @minimum 60
   * @maximum 110
   */
  cephalicIndex: number;

  /**
   * Head circumference: maximum circumference just above the brow ridges and
   * around the back of the vault, millimetres.
   *
   * @minimum 300
   * @maximum 700
   */
  circumference: number;

  /**
   * Head height: menton-to-vertex separation measured perpendicular to the
   * Frankfort plane, millimetres, following [Snyder et al. 1977, measurement
   * 25](https://math.nist.gov/~SRessler/anthrokids/data1977/descrip.htm).
   * Stature over head height is about 5.3 at age 2 and 8.0 in late adolescence
   * (UM-HSRI-77-17).
   *
   * @minimum 80
   * @maximum 320
   */
  height: number;

  /**
   * Morphological face height: Euclidean three-dimensional distance from nasion
   * to gnathion, millimetres, following the [FaceBase inter-landmark
   * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
   *
   * @minimum 40
   * @maximum 180
   */
  faceHeight: number;

  /**
   * Face width: zygion to zygion, between the most lateral points of the
   * zygomatic arches, millimetres.
   *
   * @minimum 50
   * @maximum 200
   */
  faceWidth: number;

  /**
   * Mandibular width: gonion to gonion, between the angles of the mandible,
   * millimetres.
   *
   * @minimum 40
   * @maximum 180
   */
  mandibularWidth: number;

  /**
   * Minimum frontal width: frontotemporale to frontotemporale, the narrowest
   * forehead between the temporal crests, millimetres.
   *
   * @minimum 50
   * @maximum 160
   */
  minimumFrontalWidth: number;

  /**
   * Active maximum mouth opening between the upper and lower incisal edges,
   * millimetres, as measured with a ruler in children by Verkouteren et al.
   * (2022, Eur J Oral Sci 130(3):e12869): 42.8 to 55.3 mm from 6 to 18 years.
   *
   * @minimum 5
   * @maximum 90
   */
  mouthOpening: number;

  /**
   * Lateral excursion of the lower incisors to one side, millimetres, from the
   * dental midline. The study reports 9.1 to 10.4 mm. With paired jaw
   * registration the SDK records the larger of two neutral-corrected
   * excursions here. A single measurement cannot establish symmetry.
   *
   * @minimum 0
   * @maximum 25
   */
  mandibularLaterotrusion: number;

  /**
   * Bitragion menton arc: the surface arc from tragion to tragion passing under
   * the chin through the menton, a taut tape, millimetres (ANSUR 1988, Gordon
   * et al. 1989). Absent: ANSUR 1988's women's or men's line on the face width.
   *
   * @minimum 150
   * @maximum 500
   */
  bitragionMentonArc?: number;

  /**
   * Bitragion subnasale arc: the surface arc from tragion to tragion passing
   * under the nose through the subnasale, a taut tape, millimetres (ANSUR
   * 1988). Absent: ANSUR 1988's line on the face width.
   *
   * @minimum 150
   * @maximum 500
   */
  bitragionSubnasaleArc?: number;

  /**
   * Submental inclination: the line from the menton tangent to the submental
   * contour, degrees below the Frankfort plane, backward from the menton
   * (Ellenbogen and Karlin's submental tangent). Absent: 20 degrees (declared).
   *
   * @minimum -30
   * @maximum 60
   */
  submentalInclination?: number;

  /**
   * Subnasale ahead of the soft-tissue glabella, parallel to the Frankfort
   * plane in the midsagittal plane, millimetres (negative: behind). Absent:
   * ANSUR 1988's women's or men's mean offset over the mean head length.
   *
   * @minimum -40
   * @maximum 40
   */
  subnasaleAheadOfGlabella?: number;

  /**
   * Soft-tissue glabella ahead of the soft-tissue nasion, parallel to the
   * Frankfort plane, millimetres. Absent: as `subnasaleAheadOfGlabella`.
   *
   * @minimum -15
   * @maximum 30
   */
  glabellaAheadOfNasion?: number;

  /**
   * Soft-tissue glabella above the soft-tissue nasion, normal to the Frankfort
   * plane, millimetres. Absent: ANSUR 1988's women's or men's mean share of the
   * height from menton to nasion.
   *
   * @minimum -10
   * @maximum 60
   */
  glabellaAboveNasion?: number;

  /**
   * Soft pogonion ahead of the soft-tissue glabella, parallel to the Frankfort
   * plane, millimetres (negative: behind). With `pogonionAboveMenton`, places
   * the chin's most prominent point. Absent: as `subnasaleAheadOfGlabella`.
   *
   * @minimum -60
   * @maximum 40
   */
  pogonionAheadOfGlabella?: number;

  /**
   * Soft pogonion above the menton, normal to the Frankfort plane, millimetres.
   * Absent: ANSUR 1988's women's or men's mean share of the height from menton to
   * stomion.
   *
   * @minimum 0
   * @maximum 60
   */
  pogonionAboveMenton?: number;

  /**
   * Tragion to nasion, the three-dimensional distance (FaceBase upper facial
   * depth t-n), the mean of both sides, millimetres. Absent: FaceBase's women's
   * or men's ratio of means on the head length.
   *
   * @minimum 70
   * @maximum 180
   */
  tragionNasionDepth?: number;

  /**
   * Tragion to subnasale, the three-dimensional distance (FaceBase middle
   * facial depth t-sn), the mean of both sides, millimetres. Absent: as
   * `tragionNasionDepth`.
   *
   * @minimum 70
   * @maximum 180
   */
  tragionSubnasaleDepth?: number;

  /**
   * Tragion to gnathion, the three-dimensional distance (FaceBase lower facial
   * depth t-gn), the mean of both sides, millimetres. Absent: as
   * `tragionNasionDepth`.
   *
   * @minimum 80
   * @maximum 200
   */
  tragionGnathionDepth?: number;

  /**
   * Upper lip protrusion: labrale superius ahead of the subnasale-soft pogonion
   * line, millimetres (Legan and Burstone). Absent: their norm, 3 on FaceBase's
   * women's or men's mean face height.
   *
   * @minimum -10
   * @maximum 20
   */
  upperLipProtrusion?: number;

  /**
   * Lower lip protrusion: labrale inferius ahead of the subnasale-soft pogonion
   * line, millimetres (Legan and Burstone). Absent: their norm, 2 on FaceBase's
   * women's or men's mean face height.
   *
   * @minimum -10
   * @maximum 20
   */
  lowerLipProtrusion?: number;

  /**
   * Bitragion breadth: the straight distance between the right and left tragion
   * (ANSUR), millimetres. Absent: FaceBase's women's or men's ratio of means
   * t-t / eu-eu on the head breadth.
   *
   * @minimum 90
   * @maximum 200
   */
  bitragionBreadth?: number;

  /**
   * Nasal bridge length: nasion to pronasale, a straight distance in the
   * midsagittal plane (Farkas, n-prn), millimetres. Absent: FaceBase's ratio of
   * means n-prn / n-sn on the nose height.
   *
   * @minimum 20
   * @maximum 80
   */
  nasalBridgeLength?: number;

  /**
   * Outer corner of the eye below the soft-tissue nasion, normal to the Frankfort
   * plane, millimetres (negative: above). It places the eyes in the height of the
   * face. Absent: ANSUR 1988's women's or men's mean share of the head height, from
   * sellion to the outer orbital rim.
   *
   * @minimum -10
   * @maximum 30
   */
  exocanthionBelowNasion?: number;

  /**
   * Interpupillary distance: between the middles of both pupils on eyes that look
   * straight ahead (ANSUR II), millimetres. It places the eyeballs behind the
   * lids. Absent: each eyeball stands behind the middle of its own fissure.
   *
   * @minimum 40
   * @maximum 90
   */
  interpupillaryDistance?: number;

  /**
   * Cornea behind nasion: the front of the cornea behind the soft-tissue nasion with the
   * eye looking straight ahead, along the Frankfort plane, millimetres (negative: in front).
   * It places the eyeballs in the depth of the face. Absent, the eye lies as far ahead of
   * the outer orbital rim as the average of the person's sex.
   *
   * @minimum -5
   * @maximum 30
   */
  corneaBehindNasion?: number;

  /**
   * Tragion to top of head: the vertical distance from the tragion to the top
   * of the head with the head in the Frankfort plane (ANSUR II), millimetres.
   * Absent: ANSUR II's women's or men's line on the head circumference.
   *
   * @minimum 80
   * @maximum 180
   */
  tragionTopOfHead?: number;

  /**
   * Upper facial height: nasion to stomion, the three-dimensional distance
   * (FaceBase n-sto), millimetres. With `upperLipHeight`, places the stomion.
   * Absent: ANSUR 1988's women's or men's mean share of the height from subnasale
   * to menton.
   *
   * @minimum 40
   * @maximum 120
   */
  upperFacialHeight?: number;

  /**
   * Upper lip height: subnasale to stomion, the three-dimensional distance
   * (FaceBase sn-sto), millimetres. Absent: as `upperFacialHeight`.
   *
   * @minimum 8
   * @maximum 40
   */
  upperLipHeight?: number;

  /**
   * Bitragion coronal arc: the surface arc from tragion to tragion over the top
   * of the head in the coronal plane, a taut tape (ANSUR 1988), millimetres.
   * Absent: ANSUR 1988's women's or men's line on the head circumference.
   *
   * @minimum 250
   * @maximum 450
   */
  bitragionCoronalArc?: number;

  /**
   * Cervical arrow apex: the deepest point of the cervical lordosis on the
   * back's midline skin, Stagnara's flèche cervicale read against a plumb line,
   * standing, as its horizontal distance behind the tragion, millimetres. With
   * `cervicalArrowApexBelowTragion`, places the nape's datum. Absent: the nape
   * is left to the posterior outline's minimum energy.
   *
   * @minimum 0
   * @maximum 150
   */
  cervicalArrowApexBehindTragion?: number;

  /**
   * Cervical arrow apex below the tragion, vertical, standing, millimetres.
   * Absent: as `cervicalArrowApexBehindTragion`.
   *
   * @minimum 0
   * @maximum 150
   */
  cervicalArrowApexBelowTragion?: number;

  /** Eye, nose and mouth dimensions. */
  face: IAutoMovieHumanFace;

  /** Independent left and right auricles. */
  earPair: IAutoMovieHumanPair<IAutoMovieHumanEar>;
}
