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
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * Cephalic index: maximum head breadth (eurion to eurion) over head length,
   * times 100, dimensionless.
   *
   * @exclusiveMinimum 0
   */
  cephalicIndex: number;

  /**
   * Head circumference: maximum circumference just above the brow ridges and
   * around the back of the vault, millimetres.
   *
   * @exclusiveMinimum 0
   */
  circumference: number;

  /**
   * Head height: menton-to-vertex separation measured perpendicular to the
   * Frankfort plane, millimetres, following [Snyder et al. 1977, measurement
   * 25](https://math.nist.gov/~SRessler/anthrokids/data1977/descrip.htm).
   * Stature over head height is about 5.3 at age 2 and 8.0 in late adolescence
   * (UM-HSRI-77-17).
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Morphological face height: Euclidean three-dimensional distance from nasion
   * to gnathion, the lowest point of the chin on the midline, millimetres,
   * following the [FaceBase inter-landmark
   * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
   *
   * @exclusiveMinimum 0
   */
  faceHeight: number;

  /**
   * Face width: zygion to zygion, between the most lateral points of the
   * zygomatic arches, millimetres.
   *
   * @exclusiveMinimum 0
   */
  faceWidth: number;

  /**
   * Mandibular width: gonion to gonion, between the angles of the mandible,
   * millimetres.
   *
   * @exclusiveMinimum 0
   */
  mandibularWidth: number;

  /** Jaw rotation centre ahead of tragion in millimetres. Omit to derive it from the eye and ear. */
  jawAheadOfTragion?: number;

  /** Jaw rotation centre below tragion in millimetres. Omit to derive it from the eye and ear. */
  jawBelowTragion?: number;

  /**
   * Minimum frontal width: frontotemporale to frontotemporale, the narrowest
   * forehead between the temporal crests, millimetres.
   *
   * @exclusiveMinimum 0
   */
  minimumFrontalWidth: number;

  /**
   * Active maximum mouth opening between the upper and lower incisal edges,
   * millimetres, as measured with a ruler in children by Verkouteren et al.
   * (2022, Eur J Oral Sci 130(3):e12869): 42.8 to 55.3 mm from 6 to 18 years.
   *
   * @exclusiveMinimum 0
   */
  mouthOpening: number;

  /**
   * Lateral excursion of the lower incisors to one side, millimetres, from the
   * dental midline. The study reports 9.1 to 10.4 mm. Both sides take it.
   *
   * @minimum 0
   */
  mandibularLaterotrusion: number;

  /**
   * Protrusion of the lower incisors, millimetres: how far the jaw comes forward
   * from the closed bite. Absent: 8 mm on a mean head, along the head's length.
   *
   * @minimum 0
   */
  mandibularProtrusion?: number;

  /**
   * Bitragion menton arc: the surface arc from tragion to tragion passing under
   * the chin through the menton, a taut tape, millimetres (ANSUR 1988, Gordon
   * et al. 1989). Absent: the border of the jaw is a parabola from below.
   *
   * @exclusiveMinimum 0
   */
  bitragionMentonArc?: number;

  /**
   * Bitragion subnasale arc: the surface arc from tragion to tragion passing
   * under the nose through the subnasale, a taut tape, millimetres (ANSUR
   * 1988). Without the tape, unmeasured cheek depths use the sex mean.
   *
   * @exclusiveMinimum 0
   */
  bitragionSubnasaleArc?: number;

  /**
   * Mean height of the two malar prominences above subnasale in millimetres.
   *
   * Measure the relaxed face perpendicular to the Frankfort plane under
   * each outer eye corner. Omission estimates the height from pupil level.
   *
   * @exclusiveMinimum 0
   */
  cheekHeight?: number;

  /**
   * Mean forward distance from tragion to the malar prominence under the
   * outer eye corner on the same side, in millimetres parallel to the
   * Frankfort and median planes at rest. Omission estimates the depth
   * from the tragion to subnasale span and the available cheek tape.
   *
   * @exclusiveMinimum 0
   */
  cheekProminence?: number;

  /**
   * Transverse breadth across the sides of the relaxed chin in millimetres.
   *
   * Take the two points at the fold beside the chin, 36 percent down from
   * each mouth corner to the anterior mandibular border in the Frankfort
   * frame. Omission follows the mouth width and fitted jaw border.
   *
   * @exclusiveMinimum 0
   */
  chinWidth?: number;

  /**
   * Mean forward offset of the supraorbital ridge over each pupil from
   * glabella in millimetres parallel to the Frankfort and median planes
   * with relaxed brows. Negative lies behind glabella. Omission follows
   * the elliptical ridge through the two outer orbital margins.
   */
  browProjection?: number;

  /**
   * Transverse breadth between the feet of the nasal walls in millimetres
   * at the height halfway between sellion and pronasale with the Frankfort
   * plane level. Omission estimates this breadth from the alar width.
   *
   * @exclusiveMinimum 0
   */
  bridgeBreadth?: number;

  /**
   * Mean outward offset of the relaxed cheeks in millimetres.
   *
   * On each side take the midpoint between the malar prominence and the
   * mandibular border 60 percent of the way from gonion to the chin.
   * Measure from that midpoint along the horizontal ray away from the
   * midpoint of the tragia with the Frankfort plane level. A hollow is
   * negative. Omission scales fullness with the malar to jaw distance.
   */
  cheekFullness?: number;

  /**
   * Submental inclination: the line from the menton tangent to the submental
   * contour, degrees below the Frankfort plane, backward from the menton
   * (Celebi et al. 2013; Powell and Humphreys' mentocervical angle, where
   * Ellenbogen and Karlin's 105–120 degree cervicomental angle includes
   * anterior neck lean). Absent: 5 degrees (declared).
   *
   * @minimum -90
   * @maximum 90
   */
  submentalInclination?: number;

  /**
   * Subnasale ahead of the soft-tissue glabella, parallel to the Frankfort
   * plane in the midsagittal plane, millimetres (negative: behind). Absent:
   * ANSUR 1988's women's or men's mean offset over the mean head length.
   */
  subnasaleAheadOfGlabella?: number;

  /**
   * Soft-tissue glabella ahead of the soft-tissue nasion, parallel to the
   * Frankfort plane, millimetres. Absent: as `subnasaleAheadOfGlabella`.
   */
  glabellaAheadOfNasion?: number;

  /**
   * Soft-tissue glabella above the soft-tissue nasion, normal to the Frankfort
   * plane, millimetres. Absent: ANSUR 1988's women's or men's mean share of the
   * height from menton to nasion.
   */
  glabellaAboveNasion?: number;

  /**
   * Soft pogonion ahead of the soft-tissue glabella, parallel to the Frankfort
   * plane, millimetres (negative: behind). With `pogonionAboveMenton`, places
   * the chin's most prominent point. Absent: as `subnasaleAheadOfGlabella`.
   */
  pogonionAheadOfGlabella?: number;

  /**
   * Soft pogonion above the menton, normal to the Frankfort plane, millimetres.
   * Absent: ANSUR 1988's women's or men's mean share of the height from menton to
   * stomion.
   *
   * @minimum 0
   */
  pogonionAboveMenton?: number;

  /**
   * Tragion to nasion, the three-dimensional distance (FaceBase upper facial
   * depth t-n), the mean of both sides, millimetres. Absent: FaceBase's women's
   * or men's ratio of means on the head length.
   *
   * @exclusiveMinimum 0
   */
  tragionNasionDepth?: number;

  /**
   * Tragion to subnasale, the three-dimensional distance (FaceBase middle
   * facial depth t-sn), the mean of both sides, millimetres. It places the
   * subnasale where `subnasaleAheadOfGlabella` is absent.
   *
   * @exclusiveMinimum 0
   */
  tragionSubnasaleDepth?: number;

  /**
   * Tragion to gnathion, the three-dimensional distance (FaceBase lower facial
   * depth t-gn), the mean of both sides, millimetres. It places the chin where
   * `pogonionAheadOfGlabella` is absent.
   *
   * @exclusiveMinimum 0
   */
  tragionGnathionDepth?: number;

  /**
   * Upper lip protrusion: labrale superius ahead of the subnasale-soft pogonion
   * line, millimetres (Legan and Burstone). Absent: 4.5 on FaceBase's women's or
   * men's mean face height, as Arnett's profiles have it.
   */
  upperLipProtrusion?: number;

  /**
   * Lower lip protrusion: labrale inferius ahead of the subnasale-soft pogonion
   * line, millimetres (Legan and Burstone). Absent: 3.5 on FaceBase's women's or
   * men's mean face height, as Arnett's profiles have it.
   */
  lowerLipProtrusion?: number;

  /**
   * Bitragion breadth: the straight distance between the right and left tragion
   * (ANSUR), millimetres. Absent: FaceBase's women's or men's ratio of means
   * t-t / eu-eu on the head breadth.
   *
   * @exclusiveMinimum 0
   */
  bitragionBreadth?: number;

  /**
   * Nasal bridge length: nasion to pronasale, a straight distance in the
   * midsagittal plane (Farkas, n-prn), millimetres. Absent: FaceBase's ratio of
   * means n-prn / n-sn on the nose height.
   *
   * @exclusiveMinimum 0
   */
  nasalBridgeLength?: number;

  /**
   * Outer corner of the eye below the soft-tissue nasion, normal to the Frankfort
   * plane, millimetres (negative: above). It places the eyes in the height of the
   * face. Absent: ANSUR 1988's women's or men's mean share of the head height, from
   * sellion to the outer orbital rim.
   */
  exocanthionBelowNasion?: number;

  /**
   * Interpupillary distance: between the middles of both pupils on eyes that look
   * straight ahead (ANSUR II), millimetres. It places the eyeballs behind the
   * lids. Absent: each eyeball stands behind the middle of its own fissure.
   *
   * @exclusiveMinimum 0
   */
  interpupillaryDistance?: number;

  /**
   * Cornea behind nasion: the front of the cornea behind the soft-tissue nasion with the
   * eye looking straight ahead, along the Frankfort plane, millimetres (negative: in front).
   * It places the eyeballs in the depth of the face. Absent: 0.28 of the nasal bridge
   * length (Byrd and Hobar 1993), about 13 on an average adult.
   */
  corneaBehindNasion?: number;

  /**
   * Tragion to top of head: the vertical distance from the tragion to the top
   * of the head with the head in the Frankfort plane (ANSUR II), millimetres.
   * Absent: ANSUR II's women's or men's line on the head circumference.
   *
   * @exclusiveMinimum 0
   */
  tragionTopOfHead?: number;

  /**
   * Upper facial height: nasion to stomion, the three-dimensional distance
   * (FaceBase n-sto), millimetres. With `upperLipHeight`, places the stomion.
   * Absent: ANSUR 1988's women's or men's mean share of the height from subnasale
   * to menton.
   *
   * @exclusiveMinimum 0
   */
  upperFacialHeight?: number;

  /**
   * Upper lip height: subnasale to stomion, the three-dimensional distance
   * (FaceBase sn-sto), millimetres. Absent: as `upperFacialHeight`.
   *
   * @exclusiveMinimum 0
   */
  upperLipHeight?: number;

  /**
   * Bitragion coronal arc: the surface arc from tragion to tragion over the top
   * of the head in the coronal plane, a taut tape over the pressed hair (ANSUR
   * 1988), millimetres. Absent: the vault keeps its usual shape over the breadth
   * and the height of the head.
   *
   * @exclusiveMinimum 0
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
   */
  cervicalArrowApexBehindTragion?: number;

  /**
   * Cervical arrow apex below the tragion, vertical, standing, millimetres.
   * Absent: as `cervicalArrowApexBehindTragion`.
   *
   * @minimum 0
   */
  cervicalArrowApexBelowTragion?: number;

  /** Eye, nose and mouth dimensions. */
  face: IAutoMovieHumanFace;

  /** Independent left and right auricles. */
  earPair: IAutoMovieHumanPair<IAutoMovieHumanEar>;
}
