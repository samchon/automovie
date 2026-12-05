import { humanF1LandmarksAlarBase } from "../internal/native-body/f1-landmarks/humanF1LandmarksAlarBase";
import { humanF1LandmarksCervical } from "../internal/native-body/f1-landmarks/humanF1LandmarksCervical";
import { humanF1LandmarksCheilion } from "../internal/native-body/f1-landmarks/humanF1LandmarksCheilion";
import { humanF1LandmarksEndocanthion } from "../internal/native-body/f1-landmarks/humanF1LandmarksEndocanthion";
import { humanF1LandmarksEpicondyleLateral } from "../internal/native-body/f1-landmarks/humanF1LandmarksEpicondyleLateral";
import { humanF1LandmarksEpicondyleMedial } from "../internal/native-body/f1-landmarks/humanF1LandmarksEpicondyleMedial";
import { humanF1LandmarksExocanthion } from "../internal/native-body/f1-landmarks/humanF1LandmarksExocanthion";
import { humanF1LandmarksFemoralEpicondyleLateral } from "../internal/native-body/f1-landmarks/humanF1LandmarksFemoralEpicondyleLateral";
import { humanF1LandmarksFemoralEpicondyleMedial } from "../internal/native-body/f1-landmarks/humanF1LandmarksFemoralEpicondyleMedial";
import { humanF1LandmarksGlobe } from "../internal/native-body/f1-landmarks/humanF1LandmarksGlobe";
import { humanF1LandmarksLabraleInferius } from "../internal/native-body/f1-landmarks/humanF1LandmarksLabraleInferius";
import { humanF1LandmarksMetacarpalBase } from "../internal/native-body/f1-landmarks/humanF1LandmarksMetacarpalBase";
import { humanF1LandmarksNasion } from "../internal/native-body/f1-landmarks/humanF1LandmarksNasion";
import { humanF1LandmarksPogonion } from "../internal/native-body/f1-landmarks/humanF1LandmarksPogonion";
import { humanF1LandmarksPronasale } from "../internal/native-body/f1-landmarks/humanF1LandmarksPronasale";
import { humanF1LandmarksPternion } from "../internal/native-body/f1-landmarks/humanF1LandmarksPternion";
import { humanF1LandmarksStomion } from "../internal/native-body/f1-landmarks/humanF1LandmarksStomion";
import { humanF1LandmarksStyloidRadial } from "../internal/native-body/f1-landmarks/humanF1LandmarksStyloidRadial";
import { humanF1LandmarksStyloidUlnar } from "../internal/native-body/f1-landmarks/humanF1LandmarksStyloidUlnar";
import { humanF1LandmarksSublabiale } from "../internal/native-body/f1-landmarks/humanF1LandmarksSublabiale";
import { humanF1LandmarksSubnasale } from "../internal/native-body/f1-landmarks/humanF1LandmarksSubnasale";
import { humanF1LandmarksSuprasternale } from "../internal/native-body/f1-landmarks/humanF1LandmarksSuprasternale";
import { humanF1LandmarksTragion } from "../internal/native-body/f1-landmarks/humanF1LandmarksTragion";

/**
 * f1's bony and facial landmarks on the stored side (+Z) in its reference pose: the points the segment frames need that the joint table
 * lacks.
 *
 * Frame: millimetres, forward +X, up +Y, +Z the stored side, the side whose datums the joint table holds (the reference rig's `_r`
 * joints). Its twin is the reflection in z = 0, because the reference is mirror-symmetric.
 *
 * Each value was read once from the reference skin at its palpation site by the written definition in its comment, with
 * `test/src/reference-conics/FamilyConicLandmarks.ts` (from `test/`: `pnpm conic:build`, then
 * `node .shots/esbuild/FamilyConicLandmarks.cjs`), reading of 2026-11-14 `test/.shots/family-conic-landmarks/2026-11-14T08-08-13.033Z`,
 * rounded to 0.01 mm. Each is stored in the frame of the segment it belongs to (`AutoMovieHumanF1Placing.POINTS`, re-based by
 * `FamilyConicRebase.ts --tables`) and read here through the chain at the reference pose, so this module holds no coordinate. A skin
 * reading stands on the soft tissue over the bone, so a breadth between two of them is a skin breadth and reads wider than the caliper's
 * bony breadth (Heinz et al. 2003, women, per side, `docs/sources/heinz-2003-body-dimensions.md`).
 *
 * Not stored, because the reference skin does not show them unambiguously:
 * - the anterior and posterior superior iliac spines, the xiphoid process, T8, orbitale and the scapular points: no mark on the skin;
 * - the malleoli: over sections square to the shank from 25 mm below to 25 mm above the ankle centre, the lateral extreme stands within
 *   0.33 mm of the slab's end (no prominence), and the skin bimalleolar breadth (61.3 mm) falls below the bony mean (65.2 +- 4.4 mm);
 * - the vertebra prominens: on the back median profile the point farthest behind the chord from the cervical lordosis's apex
 *   (1,510 mm) to the thoracic kyphosis's apex (1,283 mm) stands 6.6 mm behind it but at 1,384 mm, 0.814 of stature (ANSUR II women
 *   cervicale 0.857 +- 0.007, -6.3 SD) and 31.5 mm below suprasternale, where cervicale stands 0.0405 +- 0.0071 of stature above it.
 *
 * The frame each would set takes a declared substitute in the frame tree.
 */
export namespace AutoMovieHumanF1Landmarks {
  /**
   * EL, the lateral humeral epicondyle (Wu et al. 2005, 2.3.4): on the skin's section through the elbow centre (`lowerarm_r`) square to
   * the humerus's long axis (`upperarm_r` to `lowerarm_r`), the extreme along the elbow's flexion axis, the normal of the plane the
   * humerus and the forearm span (the reference's elbow stands flexed 37 degrees, so that plane is defined), on the lateral side.
   */
  export const epicondyleLateral = humanF1LandmarksEpicondyleLateral;

  /** EM, the medial humeral epicondyle: the same section's extreme on the medial side (skin breadth EL to EM 75.0 mm; bony 61.9 +- 4.2 mm). */
  export const epicondyleMedial = humanF1LandmarksEpicondyleMedial;

  /**
   * RS, the radial styloid (Wu et al. 2005, 2.3.6): on the skin's section through the wrist centre (`hand_r`) square to the forearm's
   * long axis (`lowerarm_r` to `hand_r`), the end of the section's diameter nearer the thumb's carpometacarpal joint (`thumb_01_r`).
   * The bistyloid breadth is the wrist's greatest breadth, so the diameter runs between the styloids.
   */
  export const styloidRadial = humanF1LandmarksStyloidRadial;

  /** US, the ulnar styloid: the other end of that diameter (skin bistyloid breadth 55.7 mm; bony 49.4 +- 3.3 mm). */
  export const styloidUlnar = humanF1LandmarksStyloidUlnar;

  /**
   * The lateral femoral epicondyle (Wu et al. 2002, 4.4): on the skin's section through the knee centre (`calf_r`) square to the femur's
   * long axis (`thigh_r` to `calf_r`), the extreme along the hip centres' line (+Z) made square to the femur, on the lateral side. The
   * reference's knee stands extended, so its flexion axis is not read from a bend; the hip centres' line stands for it.
   */
  export const femoralEpicondyleLateral = humanF1LandmarksFemoralEpicondyleLateral;

  /** The medial femoral epicondyle: the same section's medial extreme (skin biepicondylar breadth 107.8 mm; bony 90.5 +- 6.0 mm). */
  export const femoralEpicondyleMedial = humanF1LandmarksFemoralEpicondyleMedial;

  /**
   * Pternion, the heel's back: the skin vertex farthest behind the ankle centre along the foot's level long axis (the ankle centre to the
   * second toe's metatarsophalangeal joint, `indextoe_01_r`), below the ankle centre, within 30 mm of the foot's sagittal plane through the
   * ankle centre and 150 mm of it; 46.6 mm behind the ankle centre.
   */
  export const pternion = humanF1LandmarksPternion;

  /**
   * IJ, suprasternale, the deepest point of the jugular notch (Wu et al. 2005, 2.3.1): on the median section (z = 0), the front profile's
   * most posterior point between 1,330 and 1,430 mm high, the pit where the neck's front meets the manubrium, 3.2 mm deeper than the
   * profile at the nearer window end. Its height is 0.833 of stature (the skin's highest point, 1,699.7 mm), against ANSUR II women's
   * 0.8164 +- 0.0071 (+2.3 SD).
   */
  export const suprasternale = humanF1LandmarksSuprasternale;

  /** Pronasale, the nose's tip: on the head's median section, the front profile's most anterior point between 1,535 and 1,575 mm high. */
  export const pronasale = humanF1LandmarksPronasale;

  /** Nasion, the root of the nose: the front profile's most posterior point from 15 to 50 mm above pronasale. */
  export const nasion = humanF1LandmarksNasion;

  /** Subnasale, where the columella meets the upper lip: the front profile's most posterior point from 22 to 4 mm below pronasale. */
  export const subnasale = humanF1LandmarksSubnasale;

  /** Stomion, where the median plane meets the labial seal (Katina 2015): the middle of the lips' rim within 1.5 mm of the median plane. */
  export const stomion = humanF1LandmarksStomion;

  /** Cheilion, the mouth's corner: the labial seal's point of greatest z. */
  export const cheilion = humanF1LandmarksCheilion;

  /** Labrale inferius: going down the median profile from stomion, its first forward extreme. */
  export const labraleInferius = humanF1LandmarksLabraleInferius;

  /** Sublabiale, the labiomental sulcus's deepest point: past labrale inferius, the median profile's first backward extreme. */
  export const sublabiale = humanF1LandmarksSublabiale;

  /** Pogonion, the chin's most anterior point: past sublabiale, the median profile's first forward extreme. */
  export const pogonion = humanF1LandmarksPogonion;

  /**
   * The cervical point, the corner between the floor under the jaw and the neck's front: the median cut's point farthest behind the chord
   * from pogonion to the neck's front 60 mm below it.
   */
  export const cervical = humanF1LandmarksCervical;

  /** The eyeball's centre on +Z: the middle of the eyeball piece, a piece whose box is a cube of 18 to 36 mm within 15 percent. */
  export const globe = humanF1LandmarksGlobe;

  /** Endocanthion, the inner corner of the eye (Katina: where the two lid curves cross): the skin's rims within 6 mm of the globe, least z. */
  export const endocanthion = humanF1LandmarksEndocanthion;

  /** Exocanthion, the outer corner of the eye: the skin's rims within 6 mm of the globe, greatest z. */
  export const exocanthion = humanF1LandmarksExocanthion;

  /**
   * The alar base (Katina 2015, alare crest: the facial insertion of each alar base), over the level cuts from subnasale's height to
   * pronasale's: the floor of the sharpest valley beside the nose on +Z that turns 60 degrees or more, the most lateral of them.
   */
  export const alarBase = humanF1LandmarksAlarBase;

  /**
   * The base of the third metacarpal, Wu et al. 2005 4.3.4's proximal landmark of the hand's frame: the reference rig's bind joint
   * `middle_metacarpal_r`, read like the joint table (`FamilyConicSource.load`, native centimetres to the figure's frame), rounded to
   * 0.01 mm. The metacarpal's head is the joint table's `middle1`.
   */
  export const metacarpalBase = humanF1LandmarksMetacarpalBase;

  /**
   * Tragion, read at the tragus's crest: on the head's level section through the concha's deepest point (1,563 mm,
   * `AutoMovieHumanF1Joints.conchaRoot`), the outline point farthest out (+Z) from 0 to 20 mm in front of that point. Farkas's tragion is
   * the notch at the tragus's upper margin, a few millimetres above this crest; the head frame reads it only for its origin, the
   * bitragion midpoint.
   */
  export const tragion = humanF1LandmarksTragion;
}
