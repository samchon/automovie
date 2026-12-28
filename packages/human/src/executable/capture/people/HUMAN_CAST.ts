import type { AutoMovieHumanParameters } from "../../../generation/anatomy/AutoMovieHumanParameters";

interface ICastMember extends AutoMovieHumanParameters.IPerson {
  readonly name: string;
}

/**
 * Individual declarations for measurements, clothed captures and the site.
 *
 * ESTIMATE. These fictional people use the SDK's anatomical landmarks and
 * units. Tapes, calipers, head landmarks and finishes are independent choices
 * for each person. The first two groups compare builds at the same stature.
 * The older adults have their own eyelids, profiles and skin finish.
 * The last four are minors. Every view requires verified opaque sportswear.
 *
 * The scale follows the age bands of NHANES 2015–2018 (NCHS Series 3,
 * No. 46). The head uses FaceBase inter-landmark distances. The pigmentation
 * follows Jacques (1998).
 *
 * The breadth of a chest is taken over its ribs and leaves the breasts and the latissimus out, so its tape is longer than an ellipse of its
 * breadth and depth. Source: the public tables of ANSUR 1988 (Gordon et al. 1989, NATICK/TR-89/044), 2,208 women and 1,774 men, whose
 * chest breadth is the one of `IAutoMovieHumanBodyAnatomy`; that of ANSUR II is another. Derived from them: the tape over the sum of
 * breadth and depth is 1.748 for women, 1.654 to 1.850 between the 1st and 99th percentiles, and 1.757 for men, 1.674 to 1.853. Imani,
 * Luiza, Grace and the men have the breadth and depth of the regressions on the circumference C and the stature S, in millimetres: women
 * 9.2 + 0.2555 C + 0.0237 S and -13.2 + 0.3019 C - 0.0131 S, men -9.9 + 0.3328 C + 0.0008 S and -17.9 + 0.2809 C - 0.0099 S. The other
 * women lie within the spread by their own choice. The survey measured adults only, so three minors keep their own. Mai's tape of 718 mm
 * had no room for 241 by 196 of ribs, the latissimus beside them and two bust points. ESTIMATE: hers follow the women's regressions at her
 * size, because no table of children with all three sizes was read.
 *
 * None of these choices estimates a population or
 * identifies a participant. An underwear choice alone establishes no fit.
 *
 * @internal
 */
export const HUMAN_CAST: Readonly<Record<string, ICastMember>> = {
  hana: {
    name: "Hana", massKg: 47,
    parameters: {
      body: {
        ageYears: 29,
        anatomy: {
          sex: "female", stature: 1680, bodyFatPercentage: 18, inseam: 757,
          biacromialBreadth: 347, bideltoidBreadth: 397, bicristalBreadth: 258, kneeBreadth: 85,
          chestCircumference: 783, underbustCircumference: 693,
          waistCircumference: 610, hipCircumference: 873,
          neckCircumference: 286, neckBaseCircumference: 320,
          chestBreadth: 264, chestDepth: 201, waistBreadth: 222, waistDepth: 156,
          hipBreadth: 315, buttockDepth: 215,
          upperArmLength: 316, forearmLength: 232, elbowCircumference: 218, forearmCircumference: 210,
          upperArmCircumference: 225, wristCircumference: 147, handCircumference: 171,
          thighCircumference: 482, kneeCircumference: 320, calfCircumference: 315,
        },
      },
      head: {
        length: 181, cephalicIndex: 85, circumference: 540, height: 210,
        faceHeight: 105, faceWidth: 131, mandibularWidth: 91, minimumFrontalWidth: 106,
        mouthOpening: 49, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 2,
        subnasaleAheadOfGlabella: 3, pogonionAheadOfGlabella: -7, submentalInclination: 19,
        corneaBehindNasion: 5, upperLipProtrusion: 3, lowerLipProtrusion: 2, upperLipHeight: 20,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30, palpebralFissureHeight: 10, canthalTilt: 7, creaseHeight: 1.6, creaseDepth: 0.08 },
            right: { palpebralFissureLength: 30, palpebralFissureHeight: 10, canthalTilt: 7, creaseHeight: 1.6, creaseDepth: 0.08 },
          },
          intercanthalWidth: 34,
          nose: { width: 32, height: 47, protrusion: 15 },
          mouth: { width: 47, upperVermilionHeight: 7, lowerVermilionHeight: 9 },
        },
        earPair: {
          left: { length: 57, breadth: 29, protrusion: 17 },
          right: { length: 57, breadth: 29, protrusion: 17 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 173, handBreadth: 72, palmLength: 104, thumbLength: 53 },
          right: { handLength: 173, handBreadth: 72, palmLength: 104, thumbLength: 53 },
        },
        feet: {
          left: { footLength: 246, footBreadth: 89, ankleHeight: 60 },
          right: { footLength: 246, footBreadth: 89, ankleHeight: 60 },
        },
      },
      pigmentation: { melanin: 0.037, eumelaninShare: 0.72, haemoglobin: 0.009, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.49, wrinkles: 0.04, flush: 0.4, eyeShade: 0.31, pores: 0.51 },
        hair: {
          style: "crop", color: "darkBrown", length: 58, curl: "II",
          hairline: "bellShaped", density: 227, recession: 0,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 0.94, density: 0.86 },
          right: { color: "darkBrown", thickness: 0.94, density: 0.86 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 7.8 },
          right: { color: "darkBrown", length: 7.8 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  imani: {
    name: "Imani", massKg: 116,
    parameters: {
      body: {
        ageYears: 37,
        anatomy: {
          sex: "female", stature: 1680, bodyFatPercentage: 47, inseam: 712,
          biacromialBreadth: 383, bideltoidBreadth: 485, bicristalBreadth: 307, kneeBreadth: 99,
          chestCircumference: 1220, underbustCircumference: 1042,
          waistCircumference: 1090, hipCircumference: 1318,
          neckCircumference: 391, neckBaseCircumference: 435,
          chestBreadth: 361, chestDepth: 333, waistBreadth: 368, waistDepth: 313,
          hipBreadth: 462, buttockDepth: 357,
          upperArmLength: 327, forearmLength: 239, elbowCircumference: 291, forearmCircumference: 305,
          upperArmCircumference: 409, wristCircumference: 177, handCircumference: 201,
          thighCircumference: 786, kneeCircumference: 466, calfCircumference: 461,
        },
      },
      head: {
        length: 187, cephalicIndex: 86, circumference: 572, height: 223,
        faceHeight: 114, faceWidth: 151, mandibularWidth: 121, minimumFrontalWidth: 116,
        mouthOpening: 51, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 7, pogonionAheadOfGlabella: -5, submentalInclination: 31,
        corneaBehindNasion: 3, upperLipProtrusion: 4.5, lowerLipProtrusion: 3, upperLipHeight: 22,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30, palpebralFissureHeight: 11, canthalTilt: 3, creaseHeight: 4.3, creaseDepth: 0.15 },
            right: { palpebralFissureLength: 30, palpebralFissureHeight: 11, canthalTilt: 3, creaseHeight: 4.3, creaseDepth: 0.15 },
          },
          intercanthalWidth: 36,
          nose: { width: 41, height: 51, protrusion: 16 },
          mouth: { width: 57, upperVermilionHeight: 10, lowerVermilionHeight: 12 },
        },
        earPair: {
          left: { length: 62, breadth: 32, protrusion: 18 },
          right: { length: 62, breadth: 32, protrusion: 18 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 180, handBreadth: 82, palmLength: 109, thumbLength: 57 },
          right: { handLength: 180, handBreadth: 82, palmLength: 109, thumbLength: 57 },
        },
        feet: {
          left: { footLength: 254, footBreadth: 99, ankleHeight: 66 },
          right: { footLength: 254, footBreadth: 99, ankleHeight: 66 },
        },
      },
      pigmentation: { melanin: 0.32, eumelaninShare: 0.82, haemoglobin: 0.014, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.59, wrinkles: 0.1, flush: 0.44, eyeShade: 0.42, pores: 0.63 },
        hair: {
          style: "bob", color: "darkBrown", length: 187, curl: "VII",
          hairline: "round", density: 174, recession: 1,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 1.14, density: 0.91 },
          right: { color: "darkBrown", thickness: 1.14, density: 0.91 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 8.4 },
          right: { color: "darkBrown", length: 8.4 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  amara: {
    name: "Amara", massKg: 72,
    parameters: {
      body: {
        ageYears: 32,
        anatomy: {
          sex: "female", stature: 1680, bodyFatPercentage: 19, inseam: 742,
          biacromialBreadth: 396, bideltoidBreadth: 478, bicristalBreadth: 284, kneeBreadth: 96,
          chestCircumference: 958, underbustCircumference: 828,
          waistCircumference: 717, hipCircumference: 993,
          neckCircumference: 347, neckBaseCircumference: 381,
          chestBreadth: 326, chestDepth: 249, waistBreadth: 259, waistDepth: 189,
          hipBreadth: 360, buttockDepth: 250,
          upperArmLength: 331, forearmLength: 248, elbowCircumference: 257, forearmCircumference: 269,
          upperArmCircumference: 327, wristCircumference: 163, handCircumference: 193,
          thighCircumference: 605, kneeCircumference: 378, calfCircumference: 394,
        },
      },
      head: {
        length: 193, cephalicIndex: 79, circumference: 563, height: 226,
        faceHeight: 119, faceWidth: 145, mandibularWidth: 113, minimumFrontalWidth: 107,
        mouthOpening: 54, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 4,
        subnasaleAheadOfGlabella: 6, pogonionAheadOfGlabella: -1, submentalInclination: 14,
        corneaBehindNasion: 6, upperLipProtrusion: 3.5, lowerLipProtrusion: 3, upperLipHeight: 21,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 31, palpebralFissureHeight: 10.6, canthalTilt: 5, creaseHeight: 3.6, creaseDepth: 0.1 },
            right: { palpebralFissureLength: 31, palpebralFissureHeight: 10.6, canthalTilt: 5, creaseHeight: 3.6, creaseDepth: 0.1 },
          },
          intercanthalWidth: 35,
          nose: { width: 39, height: 53, protrusion: 18 },
          mouth: { width: 55, upperVermilionHeight: 9, lowerVermilionHeight: 11 },
        },
        earPair: {
          left: { length: 61, breadth: 33, protrusion: 20 },
          right: { length: 61, breadth: 33, protrusion: 20 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 184, handBreadth: 81, palmLength: 110, thumbLength: 59 },
          right: { handLength: 184, handBreadth: 81, palmLength: 110, thumbLength: 59 },
        },
        feet: {
          left: { footLength: 255, footBreadth: 97, ankleHeight: 62 },
          right: { footLength: 255, footBreadth: 97, ankleHeight: 62 },
        },
      },
      pigmentation: { melanin: 0.23, eumelaninShare: 0.78, haemoglobin: 0.013, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.48, wrinkles: 0.08, flush: 0.51, eyeShade: 0.3, pores: 0.52 },
        hair: {
          style: "crop", color: "black", length: 39, curl: "VIII",
          hairline: "rectangular", density: 196, recession: 0,
        },
        browPair: {
          left: { color: "black", thickness: 1.2, density: 0.97 },
          right: { color: "black", thickness: 1.2, density: 0.97 },
        },
        lashPair: {
          left: { color: "black", length: 8.8 },
          right: { color: "black", length: 8.8 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  mira: {
    name: "Mira", massKg: 62,
    parameters: {
      body: {
        ageYears: 24,
        anatomy: {
          sex: "female", stature: 1680, bodyFatPercentage: 26, inseam: 729,
          biacromialBreadth: 363, bideltoidBreadth: 426, bicristalBreadth: 294, kneeBreadth: 92,
          chestCircumference: 900, underbustCircumference: 762,
          waistCircumference: 710, hipCircumference: 991,
          neckCircumference: 312, neckBaseCircumference: 348,
          chestBreadth: 300, chestDepth: 234, waistBreadth: 250, waistDepth: 192,
          hipBreadth: 365, buttockDepth: 250,
          upperArmLength: 321, forearmLength: 235, elbowCircumference: 235, forearmCircumference: 233,
          upperArmCircumference: 270, wristCircumference: 152, handCircumference: 185,
          thighCircumference: 567, kneeCircumference: 361, calfCircumference: 353,
        },
      },
      head: {
        length: 186, cephalicIndex: 81, circumference: 548, height: 218,
        faceHeight: 111, faceWidth: 136, mandibularWidth: 98, minimumFrontalWidth: 104,
        mouthOpening: 50, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 5, pogonionAheadOfGlabella: -4, submentalInclination: 17,
        corneaBehindNasion: 4, upperLipProtrusion: 3, lowerLipProtrusion: 2, upperLipHeight: 20,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 31.8, palpebralFissureHeight: 11.7, canthalTilt: 5.5, creaseHeight: 3, creaseDepth: 0.12 },
            right: { palpebralFissureLength: 31.8, palpebralFissureHeight: 11.7, canthalTilt: 5.5, creaseHeight: 3, creaseDepth: 0.12 },
          },
          intercanthalWidth: 32,
          nose: { width: 33, height: 49, protrusion: 17.5 },
          mouth: { width: 51, upperVermilionHeight: 8.5, lowerVermilionHeight: 10.5 },
        },
        earPair: {
          left: { length: 59, breadth: 30, protrusion: 16 },
          right: { length: 59, breadth: 30, protrusion: 16 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 177, handBreadth: 76, palmLength: 105, thumbLength: 54 },
          right: { handLength: 177, handBreadth: 76, palmLength: 105, thumbLength: 54 },
        },
        feet: {
          left: { footLength: 248, footBreadth: 93, ankleHeight: 61 },
          right: { footLength: 248, footBreadth: 93, ankleHeight: 61 },
        },
      },
      pigmentation: { melanin: 0.112, eumelaninShare: 0.73, haemoglobin: 0.011, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.55, wrinkles: 0.03, flush: 0.52, eyeShade: 0.32, pores: 0.45 },
        hair: {
          style: "bob", color: "black", length: 228, curl: "III",
          hairline: "triangular", density: 211, recession: 0,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 1.02, density: 0.91 },
          right: { color: "darkBrown", thickness: 1.02, density: 0.91 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 8.6 },
          right: { color: "darkBrown", length: 8.6 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  ilyas: {
    name: "Ilyas", massKg: 49,
    parameters: {
      body: {
        ageYears: 33,
        anatomy: {
          sex: "male", stature: 1680, bodyFatPercentage: 9, inseam: 747,
          biacromialBreadth: 372, bideltoidBreadth: 421, bicristalBreadth: 248, kneeBreadth: 89,
          chestCircumference: 820, underbustCircumference: 782,
          waistCircumference: 665, hipCircumference: 861,
          neckCircumference: 331, neckBaseCircumference: 368,
          chestBreadth: 264, chestDepth: 196, waistBreadth: 232, waistDepth: 179,
          hipBreadth: 302, buttockDepth: 232,
          upperArmLength: 320, forearmLength: 250, elbowCircumference: 240, forearmCircumference: 231,
          upperArmCircumference: 242, wristCircumference: 153, handCircumference: 190,
          thighCircumference: 449, kneeCircumference: 327, calfCircumference: 312,
        },
      },
      head: {
        length: 198, cephalicIndex: 76, circumference: 561, height: 233,
        faceHeight: 128, faceWidth: 137, mandibularWidth: 103, minimumFrontalWidth: 102,
        mouthOpening: 54, mandibularLaterotrusion: 12, glabellaAheadOfNasion: 5,
        subnasaleAheadOfGlabella: 3, pogonionAheadOfGlabella: -2, submentalInclination: 16,
        corneaBehindNasion: 7, upperLipProtrusion: 2, lowerLipProtrusion: 1.4, upperLipHeight: 23,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30, palpebralFissureHeight: 9.3, canthalTilt: 2, creaseHeight: 4.5, creaseDepth: 0.17 },
            right: { palpebralFissureLength: 30, palpebralFissureHeight: 9.3, canthalTilt: 2, creaseHeight: 4.5, creaseDepth: 0.17 },
          },
          intercanthalWidth: 31,
          nose: { width: 35, height: 60, protrusion: 22 },
          mouth: { width: 51, upperVermilionHeight: 6.7, lowerVermilionHeight: 8.2 },
        },
        earPair: {
          left: { length: 66, breadth: 34, protrusion: 22 },
          right: { length: 66, breadth: 34, protrusion: 22 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 185, handBreadth: 81, palmLength: 111, thumbLength: 57 },
          right: { handLength: 185, handBreadth: 81, palmLength: 111, thumbLength: 57 },
        },
        feet: {
          left: { footLength: 255, footBreadth: 94, ankleHeight: 65 },
          right: { footLength: 255, footBreadth: 94, ankleHeight: 65 },
        },
      },
      pigmentation: { melanin: 0.088, eumelaninShare: 0.76, haemoglobin: 0.013, iris: "hazel" },
      appearance: {
        skin: { oiliness: 0.51, wrinkles: 0.13, flush: 0.44, eyeShade: 0.47, pores: 0.54 },
        hair: {
          style: "short", color: "brown", length: 112, curl: "IV",
          hairline: "triangular", density: 198, recession: 4,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 1.18, density: 0.96 },
          right: { color: "darkBrown", thickness: 1.18, density: 0.96 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 7.8 },
          right: { color: "darkBrown", length: 7.8 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  jun: {
    name: "Jun", massKg: 123,
    parameters: {
      body: {
        ageYears: 45,
        anatomy: {
          sex: "male", stature: 1680, bodyFatPercentage: 39, inseam: 695,
          biacromialBreadth: 403, bideltoidBreadth: 514, bicristalBreadth: 297, kneeBreadth: 104,
          chestCircumference: 1264, underbustCircumference: 1175,
          waistCircumference: 1242, hipCircumference: 1186,
          neckCircumference: 463, neckBaseCircumference: 519,
          chestBreadth: 412, chestDepth: 321, waistBreadth: 411, waistDepth: 368,
          hipBreadth: 418, buttockDepth: 333,
          upperArmLength: 334, forearmLength: 253, elbowCircumference: 321, forearmCircumference: 347,
          upperArmCircumference: 434, wristCircumference: 195, handCircumference: 228,
          thighCircumference: 746, kneeCircumference: 461, calfCircumference: 465,
        },
      },
      head: {
        length: 192, cephalicIndex: 87, circumference: 595, height: 237,
        faceHeight: 119, faceWidth: 157, mandibularWidth: 126, minimumFrontalWidth: 120,
        mouthOpening: 52, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -8, submentalInclination: 32,
        corneaBehindNasion: 4, upperLipProtrusion: 2, lowerLipProtrusion: 1.8, upperLipHeight: 24,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 28.5, palpebralFissureHeight: 8.5, canthalTilt: 1.5, creaseHeight: 1, creaseDepth: 0.06 },
            right: { palpebralFissureLength: 28.5, palpebralFissureHeight: 8.5, canthalTilt: 1.5, creaseHeight: 1, creaseDepth: 0.06 },
          },
          intercanthalWidth: 37,
          nose: { width: 41, height: 54, protrusion: 17 },
          mouth: { width: 54, upperVermilionHeight: 7, lowerVermilionHeight: 9 },
        },
        earPair: {
          left: { length: 67, breadth: 36, protrusion: 18 },
          right: { length: 67, breadth: 36, protrusion: 18 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 192, handBreadth: 98, palmLength: 116, thumbLength: 62 },
          right: { handLength: 192, handBreadth: 98, palmLength: 116, thumbLength: 62 },
        },
        feet: {
          left: { footLength: 258, footBreadth: 109, ankleHeight: 72 },
          right: { footLength: 258, footBreadth: 109, ankleHeight: 72 },
        },
      },
      pigmentation: { melanin: 0.048, eumelaninShare: 0.79, haemoglobin: 0.012, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.62, wrinkles: 0.22, flush: 0.45, eyeShade: 0.29, pores: 0.61 },
        hair: {
          style: "crop", color: "black", length: 26, curl: "I",
          hairline: "rectangular", density: 185, recession: 5,
        },
        browPair: {
          left: { color: "black", thickness: 1.04, density: 0.91 },
          right: { color: "black", thickness: 1.04, density: 0.91 },
        },
        lashPair: {
          left: { color: "black", length: 7.1 },
          right: { color: "black", length: 7.1 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  caio: {
    name: "Caio", massKg: 79,
    parameters: {
      body: {
        ageYears: 26,
        anatomy: {
          sex: "male", stature: 1680, bodyFatPercentage: 12, inseam: 720,
          biacromialBreadth: 421, bideltoidBreadth: 509, bicristalBreadth: 266, kneeBreadth: 102,
          chestCircumference: 1095, underbustCircumference: 973,
          waistCircumference: 783, hipCircumference: 992,
          neckCircumference: 391, neckBaseCircumference: 435,
          chestBreadth: 356, chestDepth: 273, waistBreadth: 272, waistDepth: 219,
          hipBreadth: 348, buttockDepth: 265,
          upperArmLength: 331, forearmLength: 258, elbowCircumference: 297, forearmCircumference: 309,
          upperArmCircumference: 376, wristCircumference: 179, handCircumference: 219,
          thighCircumference: 618, kneeCircumference: 390, calfCircumference: 405,
        },
      },
      head: {
        length: 195, cephalicIndex: 82, circumference: 581, height: 234,
        faceHeight: 124, faceWidth: 149, mandibularWidth: 121, minimumFrontalWidth: 114,
        mouthOpening: 56, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 6,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: 1, submentalInclination: 13,
        corneaBehindNasion: 9, upperLipProtrusion: 3, lowerLipProtrusion: 2, upperLipHeight: 21,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 31, palpebralFissureHeight: 10, canthalTilt: 4, creaseHeight: 5, creaseDepth: 0.17 },
            right: { palpebralFissureLength: 31, palpebralFissureHeight: 10, canthalTilt: 4, creaseHeight: 5, creaseDepth: 0.17 },
          },
          intercanthalWidth: 34,
          nose: { width: 39, height: 56, protrusion: 21 },
          mouth: { width: 55, upperVermilionHeight: 7.5, lowerVermilionHeight: 9 },
        },
        earPair: {
          left: { length: 65, breadth: 33, protrusion: 21 },
          right: { length: 65, breadth: 33, protrusion: 21 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 190, handBreadth: 93, palmLength: 113, thumbLength: 61 },
          right: { handLength: 190, handBreadth: 93, palmLength: 113, thumbLength: 61 },
        },
        feet: {
          left: { footLength: 262, footBreadth: 104, ankleHeight: 69 },
          right: { footLength: 262, footBreadth: 104, ankleHeight: 69 },
        },
      },
      pigmentation: { melanin: 0.145, eumelaninShare: 0.77, haemoglobin: 0.015, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.61, wrinkles: 0.05, flush: 0.57, eyeShade: 0.32, pores: 0.58 },
        hair: {
          style: "crop", color: "brown", length: 65, curl: "V",
          hairline: "round", density: 201, recession: 0,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 1.3, density: 0.95 },
          right: { color: "darkBrown", thickness: 1.3, density: 0.95 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 8.1 },
          right: { color: "darkBrown", length: 8.1 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  tomas: {
    name: "Tomas", massKg: 71,
    parameters: {
      body: {
        ageYears: 41,
        anatomy: {
          sex: "male", stature: 1680, bodyFatPercentage: 21, inseam: 707,
          biacromialBreadth: 389, bideltoidBreadth: 456, bicristalBreadth: 273, kneeBreadth: 97,
          chestCircumference: 980, underbustCircumference: 918,
          waistCircumference: 850, hipCircumference: 959,
          neckCircumference: 371, neckBaseCircumference: 407,
          chestBreadth: 318, chestDepth: 241, waistBreadth: 289, waistDepth: 242,
          hipBreadth: 338, buttockDepth: 252,
          upperArmLength: 328, forearmLength: 251, elbowCircumference: 268, forearmCircumference: 276,
          upperArmCircumference: 313, wristCircumference: 171, handCircumference: 203,
          thighCircumference: 539, kneeCircumference: 373, calfCircumference: 374,
        },
      },
      head: {
        length: 190, cephalicIndex: 81, circumference: 564, height: 225,
        faceHeight: 117, faceWidth: 143, mandibularWidth: 109, minimumFrontalWidth: 110,
        mouthOpening: 53, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 4,
        subnasaleAheadOfGlabella: 5, pogonionAheadOfGlabella: -3, submentalInclination: 21,
        corneaBehindNasion: 6, upperLipProtrusion: 3, lowerLipProtrusion: 2.7, upperLipHeight: 22,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30.5, palpebralFissureHeight: 10.6, canthalTilt: 3.5, creaseHeight: 3.7, creaseDepth: 0.13 },
            right: { palpebralFissureLength: 30.5, palpebralFissureHeight: 10.6, canthalTilt: 3.5, creaseHeight: 3.7, creaseDepth: 0.13 },
          },
          intercanthalWidth: 34.5,
          nose: { width: 37, height: 53, protrusion: 19 },
          mouth: { width: 53.5, upperVermilionHeight: 8.2, lowerVermilionHeight: 10 },
        },
        earPair: {
          left: { length: 63, breadth: 32, protrusion: 19 },
          right: { length: 63, breadth: 32, protrusion: 19 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 187, handBreadth: 87, palmLength: 114, thumbLength: 60 },
          right: { handLength: 187, handBreadth: 87, palmLength: 114, thumbLength: 60 },
        },
        feet: {
          left: { footLength: 254, footBreadth: 98, ankleHeight: 67 },
          right: { footLength: 254, footBreadth: 98, ankleHeight: 67 },
        },
      },
      pigmentation: { melanin: 0.071, eumelaninShare: 0.68, haemoglobin: 0.014, iris: "hazel" },
      appearance: {
        skin: { oiliness: 0.53, wrinkles: 0.18, flush: 0.52, eyeShade: 0.36, pores: 0.6 },
        hair: {
          style: "short", color: "auburn", length: 73, curl: "III",
          hairline: "bellShaped", density: 183, recession: 6,
        },
        browPair: {
          left: { color: "brown", thickness: 1.26, density: 0.98 },
          right: { color: "brown", thickness: 1.26, density: 0.98 },
        },
        lashPair: {
          left: { color: "brown", length: 7.5 },
          right: { color: "brown", length: 7.5 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  yuna: {
    name: "Yuna", massKg: 69,
    parameters: {
      body: {
        ageYears: 28,
        anatomy: {
          sex: "female", stature: 1783, bodyFatPercentage: 23, inseam: 812,
          biacromialBreadth: 391, bideltoidBreadth: 453, bicristalBreadth: 297, kneeBreadth: 97,
          chestCircumference: 931, underbustCircumference: 803,
          waistCircumference: 729, hipCircumference: 1010,
          neckCircumference: 326, neckBaseCircumference: 366,
          chestBreadth: 307, chestDepth: 247, waistBreadth: 258, waistDepth: 198,
          hipBreadth: 372, buttockDepth: 255,
          upperArmLength: 345, forearmLength: 258, elbowCircumference: 240, forearmCircumference: 244,
          upperArmCircumference: 278, wristCircumference: 162, handCircumference: 191,
          thighCircumference: 583, kneeCircumference: 375, calfCircumference: 367,
        },
      },
      head: {
        length: 190, cephalicIndex: 84, circumference: 569, height: 223,
        faceHeight: 116, faceWidth: 141, mandibularWidth: 106, minimumFrontalWidth: 108,
        mouthOpening: 51, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 2.5,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -2, submentalInclination: 16,
        corneaBehindNasion: 5, upperLipProtrusion: 2, lowerLipProtrusion: 1.7, upperLipHeight: 21,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30.7, palpebralFissureHeight: 10.5, canthalTilt: 7.5, creaseHeight: 2, creaseDepth: 0.08 },
            right: { palpebralFissureLength: 30.7, palpebralFissureHeight: 10.5, canthalTilt: 7.5, creaseHeight: 2, creaseDepth: 0.08 },
          },
          intercanthalWidth: 35,
          nose: { width: 34, height: 52, protrusion: 17 },
          mouth: { width: 50, upperVermilionHeight: 7.4, lowerVermilionHeight: 9.5 },
        },
        earPair: {
          left: { length: 61, breadth: 30, protrusion: 18 },
          right: { length: 61, breadth: 30, protrusion: 18 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 189, handBreadth: 80, palmLength: 111, thumbLength: 58 },
          right: { handLength: 189, handBreadth: 80, palmLength: 111, thumbLength: 58 },
        },
        feet: {
          left: { footLength: 265, footBreadth: 96, ankleHeight: 65 },
          right: { footLength: 265, footBreadth: 96, ankleHeight: 65 },
        },
      },
      pigmentation: { melanin: 0.023, eumelaninShare: 0.73, haemoglobin: 0.008, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.53, wrinkles: 0.04, flush: 0.66, eyeShade: 0.24, pores: 0.43 },
        hair: {
          style: "bob", color: "black", length: 274, curl: "I",
          hairline: "rectangular", density: 229, recession: 0,
        },
        browPair: {
          left: { color: "black", thickness: 1, density: 0.87 },
          right: { color: "black", thickness: 1, density: 0.87 },
        },
        lashPair: {
          left: { color: "black", length: 8.2 },
          right: { color: "black", length: 8.2 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  adil: {
    name: "Adil", massKg: 92,
    parameters: {
      body: {
        ageYears: 31,
        anatomy: {
          sex: "male", stature: 1910, bodyFatPercentage: 17, inseam: 868,
          biacromialBreadth: 431, bideltoidBreadth: 506, bicristalBreadth: 299, kneeBreadth: 105,
          chestCircumference: 1071, underbustCircumference: 1002,
          waistCircumference: 885, hipCircumference: 1060,
          neckCircumference: 390, neckBaseCircumference: 435,
          chestBreadth: 348, chestDepth: 264, waistBreadth: 306, waistDepth: 249,
          hipBreadth: 368, buttockDepth: 284,
          upperArmLength: 373, forearmLength: 288, elbowCircumference: 288, forearmCircumference: 304,
          upperArmCircumference: 349, wristCircumference: 187, handCircumference: 228,
          thighCircumference: 601, kneeCircumference: 406, calfCircumference: 405,
        },
      },
      head: {
        length: 202, cephalicIndex: 78, circumference: 589, height: 242,
        faceHeight: 131, faceWidth: 147, mandibularWidth: 115, minimumFrontalWidth: 113,
        mouthOpening: 58, mandibularLaterotrusion: 12, glabellaAheadOfNasion: 6,
        subnasaleAheadOfGlabella: 6, pogonionAheadOfGlabella: 2, submentalInclination: 15,
        corneaBehindNasion: 8, upperLipProtrusion: 3.5, lowerLipProtrusion: 2, upperLipHeight: 25,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 32, palpebralFissureHeight: 10, canthalTilt: 3, creaseHeight: 5.4, creaseDepth: 0.16 },
            right: { palpebralFissureLength: 32, palpebralFissureHeight: 10, canthalTilt: 3, creaseHeight: 5.4, creaseDepth: 0.16 },
          },
          intercanthalWidth: 35,
          nose: { width: 39, height: 61, protrusion: 23 },
          mouth: { width: 58, upperVermilionHeight: 7, lowerVermilionHeight: 9.7 },
        },
        earPair: {
          left: { length: 70, breadth: 35, protrusion: 20 },
          right: { length: 70, breadth: 35, protrusion: 20 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 207, handBreadth: 96, palmLength: 125, thumbLength: 67 },
          right: { handLength: 207, handBreadth: 96, palmLength: 125, thumbLength: 67 },
        },
        feet: {
          left: { footLength: 292, footBreadth: 110, ankleHeight: 72 },
          right: { footLength: 292, footBreadth: 110, ankleHeight: 72 },
        },
      },
      pigmentation: { melanin: 0.119, eumelaninShare: 0.78, haemoglobin: 0.011, iris: "lightBrown" },
      appearance: {
        skin: { oiliness: 0.63, wrinkles: 0.08, flush: 0.49, eyeShade: 0.35, pores: 0.6 },
        hair: {
          style: "crop", color: "black", length: 46, curl: "VI",
          hairline: "bellShaped", density: 208, recession: 1,
        },
        browPair: {
          left: { color: "black", thickness: 1.14, density: 0.92 },
          right: { color: "black", thickness: 1.14, density: 0.92 },
        },
        lashPair: {
          left: { color: "black", length: 7.9 },
          right: { color: "black", length: 7.9 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  reva: {
    name: "Reva", massKg: 58,
    parameters: {
      body: {
        ageYears: 38,
        anatomy: {
          sex: "female", stature: 1513, bodyFatPercentage: 30, inseam: 622,
          biacromialBreadth: 366, bideltoidBreadth: 425, bicristalBreadth: 283, kneeBreadth: 91,
          chestCircumference: 919, underbustCircumference: 785,
          waistCircumference: 776, hipCircumference: 969,
          neckCircumference: 322, neckBaseCircumference: 362,
          chestBreadth: 303, chestDepth: 242, waistBreadth: 278, waistDepth: 208,
          hipBreadth: 346, buttockDepth: 249,
          upperArmLength: 291, forearmLength: 215, elbowCircumference: 235, forearmCircumference: 240,
          upperArmCircumference: 282, wristCircumference: 154, handCircumference: 177,
          thighCircumference: 548, kneeCircumference: 352, calfCircumference: 354,
        },
      },
      head: {
        length: 178, cephalicIndex: 85, circumference: 539, height: 207,
        faceHeight: 106, faceWidth: 137, mandibularWidth: 101, minimumFrontalWidth: 107,
        mouthOpening: 47, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -5, submentalInclination: 24,
        corneaBehindNasion: 3, upperLipProtrusion: 3, lowerLipProtrusion: 2, upperLipHeight: 19,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 29.7, palpebralFissureHeight: 11.2, canthalTilt: 4, creaseHeight: 4.4, creaseDepth: 0.15 },
            right: { palpebralFissureLength: 29.7, palpebralFissureHeight: 11.2, canthalTilt: 4, creaseHeight: 4.4, creaseDepth: 0.15 },
          },
          intercanthalWidth: 33,
          nose: { width: 36, height: 46, protrusion: 16 },
          mouth: { width: 49, upperVermilionHeight: 8, lowerVermilionHeight: 10 },
        },
        earPair: {
          left: { length: 57, breadth: 31, protrusion: 19 },
          right: { length: 57, breadth: 31, protrusion: 19 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 163, handBreadth: 74, palmLength: 97, thumbLength: 50 },
          right: { handLength: 163, handBreadth: 74, palmLength: 97, thumbLength: 50 },
        },
        feet: {
          left: { footLength: 227, footBreadth: 91, ankleHeight: 57 },
          right: { footLength: 227, footBreadth: 91, ankleHeight: 57 },
        },
      },
      pigmentation: { melanin: 0.16, eumelaninShare: 0.77, haemoglobin: 0.013, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.44, wrinkles: 0.16, flush: 0.53, eyeShade: 0.44, pores: 0.5 },
        hair: {
          style: "bob", color: "auburn", length: 210, curl: "IV",
          hairline: "round", density: 202, recession: 0,
        },
        browPair: {
          left: { color: "brown", thickness: 1.12, density: 0.96 },
          right: { color: "brown", thickness: 1.12, density: 0.96 },
        },
        lashPair: {
          left: { color: "brown", length: 8.1 },
          right: { color: "brown", length: 8.1 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  kojo: {
    name: "Kojo", massKg: 78,
    parameters: {
      body: {
        ageYears: 51,
        anatomy: {
          sex: "male", stature: 1604, bodyFatPercentage: 24, inseam: 658,
          biacromialBreadth: 407, bideltoidBreadth: 478, bicristalBreadth: 279, kneeBreadth: 101,
          chestCircumference: 1057, underbustCircumference: 986,
          waistCircumference: 930, hipCircumference: 995,
          neckCircumference: 406, neckBaseCircumference: 449,
          chestBreadth: 343, chestDepth: 263, waistBreadth: 311, waistDepth: 273,
          hipBreadth: 342, buttockDepth: 270,
          upperArmLength: 325, forearmLength: 236, elbowCircumference: 279, forearmCircumference: 291,
          upperArmCircumference: 342, wristCircumference: 178, handCircumference: 215,
          thighCircumference: 562, kneeCircumference: 390, calfCircumference: 385,
        },
      },
      head: {
        length: 194, cephalicIndex: 79, circumference: 569, height: 230,
        faceHeight: 123, faceWidth: 142, mandibularWidth: 105, minimumFrontalWidth: 108,
        mouthOpening: 55, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 5,
        subnasaleAheadOfGlabella: 7, pogonionAheadOfGlabella: -4, submentalInclination: 24,
        corneaBehindNasion: 3, upperLipProtrusion: 4, lowerLipProtrusion: 3, upperLipHeight: 23,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 29, palpebralFissureHeight: 9.6, canthalTilt: 2.5, creaseHeight: 3, creaseDepth: 0.13 },
            right: { palpebralFissureLength: 29, palpebralFissureHeight: 9.6, canthalTilt: 2.5, creaseHeight: 3, creaseDepth: 0.13 },
          },
          intercanthalWidth: 36,
          nose: { width: 43, height: 55, protrusion: 16.5 },
          mouth: { width: 56, upperVermilionHeight: 9.4, lowerVermilionHeight: 10.7 },
        },
        earPair: {
          left: { length: 68, breadth: 36, protrusion: 23 },
          right: { length: 68, breadth: 36, protrusion: 23 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 183, handBreadth: 91, palmLength: 112, thumbLength: 58 },
          right: { handLength: 183, handBreadth: 91, palmLength: 112, thumbLength: 58 },
        },
        feet: {
          left: { footLength: 250, footBreadth: 103, ankleHeight: 67 },
          right: { footLength: 250, footBreadth: 103, ankleHeight: 67 },
        },
      },
      pigmentation: { melanin: 0.364, eumelaninShare: 0.86, haemoglobin: 0.017, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.56, wrinkles: 0.29, flush: 0.37, eyeShade: 0.41, pores: 0.7 },
        hair: {
          style: "crop", color: "black", length: 11, curl: "VII",
          hairline: "mShaped", density: 147, recession: 9,
        },
        browPair: {
          left: { color: "black", thickness: 1.32, density: 0.94 },
          right: { color: "black", thickness: 1.32, density: 0.94 },
        },
        lashPair: {
          left: { color: "black", length: 7.6 },
          right: { color: "black", length: 7.6 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  olivia: {
    name: "Olivia", massKg: 52,
    parameters: {
      body: {
        ageYears: 44,
        anatomy: {
          sex: "female", stature: 1805, bodyFatPercentage: 17, inseam: 834,
          biacromialBreadth: 374, bideltoidBreadth: 414, bicristalBreadth: 275, kneeBreadth: 91,
          chestCircumference: 816, underbustCircumference: 718,
          waistCircumference: 640, hipCircumference: 908,
          neckCircumference: 297, neckBaseCircumference: 331,
          chestBreadth: 282, chestDepth: 196, waistBreadth: 234, waistDepth: 164,
          hipBreadth: 333, buttockDepth: 218,
          upperArmLength: 344, forearmLength: 261, elbowCircumference: 225, forearmCircumference: 220,
          upperArmCircumference: 234, wristCircumference: 145, handCircumference: 183,
          thighCircumference: 502, kneeCircumference: 339, calfCircumference: 326,
        },
      },
      head: {
        length: 191, cephalicIndex: 78, circumference: 551, height: 228,
        faceHeight: 123, faceWidth: 132, mandibularWidth: 94, minimumFrontalWidth: 102,
        mouthOpening: 52, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 4,
        subnasaleAheadOfGlabella: 2, pogonionAheadOfGlabella: -1, submentalInclination: 16,
        corneaBehindNasion: 6, upperLipProtrusion: 2, lowerLipProtrusion: 1, upperLipHeight: 22,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30.6, palpebralFissureHeight: 10, canthalTilt: 2, creaseHeight: 4.7, creaseDepth: 0.14 },
            right: { palpebralFissureLength: 30.6, palpebralFissureHeight: 10, canthalTilt: 2, creaseHeight: 4.7, creaseDepth: 0.14 },
          },
          intercanthalWidth: 31,
          nose: { width: 32, height: 56, protrusion: 20 },
          mouth: { width: 50, upperVermilionHeight: 6.5, lowerVermilionHeight: 8 },
        },
        earPair: {
          left: { length: 65, breadth: 32, protrusion: 18 },
          right: { length: 65, breadth: 32, protrusion: 18 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 187, handBreadth: 76, palmLength: 113, thumbLength: 56 },
          right: { handLength: 187, handBreadth: 76, palmLength: 113, thumbLength: 56 },
        },
        feet: {
          left: { footLength: 268, footBreadth: 92, ankleHeight: 64 },
          right: { footLength: 268, footBreadth: 92, ankleHeight: 64 },
        },
      },
      pigmentation: { melanin: 0.015, eumelaninShare: 0.52, haemoglobin: 0.009, iris: "green" },
      appearance: {
        skin: { oiliness: 0.42, wrinkles: 0.23, flush: 0.73, eyeShade: 0.41, pores: 0.54 },
        hair: {
          style: "bob", color: "red", length: 265, curl: "III",
          hairline: "triangular", density: 189, recession: 2,
        },
        browPair: {
          left: { color: "auburn", thickness: 0.86, density: 0.78 },
          right: { color: "auburn", thickness: 0.86, density: 0.78 },
        },
        lashPair: {
          left: { color: "auburn", length: 7.9 },
          right: { color: "auburn", length: 7.9 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  ren: {
    name: "Ren", massKg: 58,
    parameters: {
      body: {
        ageYears: 23,
        anatomy: {
          sex: "male", stature: 1850, bodyFatPercentage: 10, inseam: 839,
          biacromialBreadth: 388, bideltoidBreadth: 438, bicristalBreadth: 260, kneeBreadth: 94,
          chestCircumference: 865, underbustCircumference: 827,
          waistCircumference: 699, hipCircumference: 905,
          neckCircumference: 341, neckBaseCircumference: 377,
          chestBreadth: 280, chestDepth: 207, waistBreadth: 246, waistDepth: 190,
          hipBreadth: 319, buttockDepth: 237,
          upperArmLength: 351, forearmLength: 278, elbowCircumference: 251, forearmCircumference: 250,
          upperArmCircumference: 251, wristCircumference: 158, handCircumference: 207,
          thighCircumference: 485, kneeCircumference: 345, calfCircumference: 328,
        },
      },
      head: {
        length: 199, cephalicIndex: 80, circumference: 578, height: 238,
        faceHeight: 126, faceWidth: 141, mandibularWidth: 104, minimumFrontalWidth: 111,
        mouthOpening: 54, mandibularLaterotrusion: 11, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -3, submentalInclination: 17,
        corneaBehindNasion: 6, upperLipProtrusion: 3, lowerLipProtrusion: 2.2, upperLipHeight: 23,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 32, palpebralFissureHeight: 9, canthalTilt: 6, creaseHeight: 1.5, creaseDepth: 0.08 },
            right: { palpebralFissureLength: 32, palpebralFissureHeight: 9, canthalTilt: 6, creaseHeight: 1.5, creaseDepth: 0.08 },
          },
          intercanthalWidth: 35,
          nose: { width: 35, height: 57, protrusion: 18 },
          mouth: { width: 52, upperVermilionHeight: 7, lowerVermilionHeight: 9 },
        },
        earPair: {
          left: { length: 65, breadth: 34, protrusion: 20 },
          right: { length: 65, breadth: 34, protrusion: 20 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 196, handBreadth: 88, palmLength: 117, thumbLength: 63 },
          right: { handLength: 196, handBreadth: 88, palmLength: 117, thumbLength: 63 },
        },
        feet: {
          left: { footLength: 281, footBreadth: 99, ankleHeight: 68 },
          right: { footLength: 281, footBreadth: 99, ankleHeight: 68 },
        },
      },
      pigmentation: { melanin: 0.042, eumelaninShare: 0.8, haemoglobin: 0.008, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.6, wrinkles: 0.03, flush: 0.38, eyeShade: 0.29, pores: 0.48 },
        hair: {
          style: "short", color: "darkBrown", length: 97, curl: "I",
          hairline: "rectangular", density: 239, recession: 0,
        },
        browPair: {
          left: { color: "black", thickness: 1.02, density: 0.92 },
          right: { color: "black", thickness: 1.02, density: 0.92 },
        },
        lashPair: {
          left: { color: "black", length: 7.6 },
          right: { color: "black", length: 7.6 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  luiza: {
    name: "Luiza", massKg: 104,
    parameters: {
      body: {
        ageYears: 52,
        anatomy: {
          sex: "female", stature: 1548, bodyFatPercentage: 49, inseam: 637,
          biacromialBreadth: 369, bideltoidBreadth: 466, bicristalBreadth: 294, kneeBreadth: 97,
          chestCircumference: 1185, underbustCircumference: 1031,
          waistCircumference: 1120, hipCircumference: 1279,
          neckCircumference: 389, neckBaseCircumference: 448,
          chestBreadth: 349, chestDepth: 324, waistBreadth: 371, waistDepth: 333,
          hipBreadth: 448, buttockDepth: 348,
          upperArmLength: 304, forearmLength: 224, elbowCircumference: 292, forearmCircumference: 303,
          upperArmCircumference: 408, wristCircumference: 173, handCircumference: 193,
          thighCircumference: 731, kneeCircumference: 440, calfCircumference: 442,
        },
      },
      head: {
        length: 182, cephalicIndex: 86, circumference: 557, height: 218,
        faceHeight: 112, faceWidth: 146, mandibularWidth: 115, minimumFrontalWidth: 113,
        mouthOpening: 49, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 6, pogonionAheadOfGlabella: -5, submentalInclination: 33,
        corneaBehindNasion: 4, upperLipProtrusion: 4, lowerLipProtrusion: 3, upperLipHeight: 22,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 29, palpebralFissureHeight: 11.8, canthalTilt: 3, creaseHeight: 4.8, creaseDepth: 0.16 },
            right: { palpebralFissureLength: 29, palpebralFissureHeight: 11.8, canthalTilt: 3, creaseHeight: 4.8, creaseDepth: 0.16 },
          },
          intercanthalWidth: 34,
          nose: { width: 38, height: 51, protrusion: 17 },
          mouth: { width: 54, upperVermilionHeight: 9, lowerVermilionHeight: 11 },
        },
        earPair: {
          left: { length: 62, breadth: 33, protrusion: 20 },
          right: { length: 62, breadth: 33, protrusion: 20 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 170, handBreadth: 82, palmLength: 101, thumbLength: 54 },
          right: { handLength: 170, handBreadth: 82, palmLength: 101, thumbLength: 54 },
        },
        feet: {
          left: { footLength: 234, footBreadth: 100, ankleHeight: 60 },
          right: { footLength: 234, footBreadth: 100, ankleHeight: 60 },
        },
      },
      pigmentation: { melanin: 0.19, eumelaninShare: 0.74, haemoglobin: 0.016, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.57, wrinkles: 0.32, flush: 0.53, eyeShade: 0.48, pores: 0.59 },
        hair: {
          style: "bob", color: "black", length: 192, curl: "V",
          hairline: "round", density: 187, recession: 3,
        },
        browPair: {
          left: { color: "darkBrown", thickness: 1.06, density: 0.8 },
          right: { color: "darkBrown", thickness: 1.06, density: 0.8 },
        },
        lashPair: {
          left: { color: "darkBrown", length: 7.7 },
          right: { color: "darkBrown", length: 7.7 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  oscar: {
    name: "Oscar", massKg: 103,
    parameters: {
      body: {
        ageYears: 56,
        anatomy: {
          sex: "male", stature: 1605, bodyFatPercentage: 36, inseam: 648,
          biacromialBreadth: 395, bideltoidBreadth: 497, bicristalBreadth: 282, kneeBreadth: 103,
          chestCircumference: 1169, underbustCircumference: 1106,
          waistCircumference: 1152, hipCircumference: 1137,
          neckCircumference: 437, neckBaseCircumference: 491,
          chestBreadth: 380, chestDepth: 295, waistBreadth: 380, waistDepth: 346,
          hipBreadth: 385, buttockDepth: 321,
          upperArmLength: 313, forearmLength: 240, elbowCircumference: 305, forearmCircumference: 317,
          upperArmCircumference: 404, wristCircumference: 184, handCircumference: 225,
          thighCircumference: 674, kneeCircumference: 424, calfCircumference: 433,
        },
      },
      head: {
        length: 196, cephalicIndex: 83, circumference: 584, height: 238,
        faceHeight: 124, faceWidth: 153, mandibularWidth: 124, minimumFrontalWidth: 118,
        mouthOpening: 55, mandibularLaterotrusion: 12, glabellaAheadOfNasion: 6,
        subnasaleAheadOfGlabella: 5, pogonionAheadOfGlabella: -6, submentalInclination: 30,
        corneaBehindNasion: 8, upperLipProtrusion: 2, lowerLipProtrusion: 1, upperLipHeight: 24,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 28, palpebralFissureHeight: 8.7, canthalTilt: 1, creaseHeight: 3.5, creaseDepth: 0.18 },
            right: { palpebralFissureLength: 28, palpebralFissureHeight: 8.7, canthalTilt: 1, creaseHeight: 3.5, creaseDepth: 0.18 },
          },
          intercanthalWidth: 34,
          nose: { width: 41, height: 59, protrusion: 23 },
          mouth: { width: 57, upperVermilionHeight: 6.5, lowerVermilionHeight: 8.3 },
        },
        earPair: {
          left: { length: 71, breadth: 36, protrusion: 22 },
          right: { length: 71, breadth: 36, protrusion: 22 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 181, handBreadth: 94, palmLength: 108, thumbLength: 59 },
          right: { handLength: 181, handBreadth: 94, palmLength: 108, thumbLength: 59 },
        },
        feet: {
          left: { footLength: 249, footBreadth: 107, ankleHeight: 70 },
          right: { footLength: 249, footBreadth: 107, ankleHeight: 70 },
        },
      },
      pigmentation: { melanin: 0.021, eumelaninShare: 0.59, haemoglobin: 0.012, iris: "blue" },
      appearance: {
        skin: { oiliness: 0.48, wrinkles: 0.39, flush: 0.71, eyeShade: 0.51, pores: 0.72 },
        hair: {
          style: "short", color: "gray", length: 64, curl: "II",
          hairline: "mShaped", density: 131, recession: 14,
        },
        browPair: {
          left: { color: "lightBrown", thickness: 1.2, density: 0.87 },
          right: { color: "lightBrown", thickness: 1.2, density: 0.87 },
        },
        lashPair: {
          left: { color: "lightBrown", length: 7 },
          right: { color: "lightBrown", length: 7 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  grace: {
    name: "Grace", massKg: 79,
    parameters: {
      body: {
        ageYears: 69,
        anatomy: {
          sex: "female", stature: 1591, bodyFatPercentage: 38, inseam: 657,
          biacromialBreadth: 358, bideltoidBreadth: 441, bicristalBreadth: 290, kneeBreadth: 93,
          chestCircumference: 1054, underbustCircumference: 902,
          waistCircumference: 946, hipCircumference: 1094,
          neckCircumference: 346, neckBaseCircumference: 384,
          chestBreadth: 316, chestDepth: 284, waistBreadth: 327, waistDepth: 265,
          hipBreadth: 390, buttockDepth: 287,
          upperArmLength: 305, forearmLength: 221, elbowCircumference: 261, forearmCircumference: 257,
          upperArmCircumference: 333, wristCircumference: 164, handCircumference: 186,
          thighCircumference: 603, kneeCircumference: 386, calfCircumference: 376,
        },
      },
      head: {
        length: 188, cephalicIndex: 80, circumference: 550, height: 221,
        faceHeight: 117, faceWidth: 140, mandibularWidth: 108, minimumFrontalWidth: 106,
        mouthOpening: 47, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 3,
        subnasaleAheadOfGlabella: 5, pogonionAheadOfGlabella: -6, submentalInclination: 27,
        corneaBehindNasion: 4, upperLipProtrusion: 2.6, lowerLipProtrusion: 1.7, upperLipHeight: 25,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 28, palpebralFissureHeight: 8.9, canthalTilt: 1.5, creaseHeight: 4.6, creaseDepth: 0.16 },
            right: { palpebralFissureLength: 28, palpebralFissureHeight: 8.9, canthalTilt: 1.5, creaseHeight: 4.6, creaseDepth: 0.16 },
          },
          intercanthalWidth: 35,
          nose: { width: 42, height: 53, protrusion: 16 },
          mouth: { width: 55, upperVermilionHeight: 6.8, lowerVermilionHeight: 8 },
        },
        earPair: {
          left: { length: 68, breadth: 34, protrusion: 22 },
          right: { length: 68, breadth: 34, protrusion: 22 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 170, handBreadth: 77, palmLength: 103, thumbLength: 54 },
          right: { handLength: 170, handBreadth: 77, palmLength: 103, thumbLength: 54 },
        },
        feet: {
          left: { footLength: 238, footBreadth: 95, ankleHeight: 59 },
          right: { footLength: 238, footBreadth: 95, ankleHeight: 59 },
        },
      },
      pigmentation: { melanin: 0.266, eumelaninShare: 0.82, haemoglobin: 0.015, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.32, wrinkles: 0.64, flush: 0.49, eyeShade: 0.62, pores: 0.62 },
        hair: {
          style: "short", color: "gray", length: 93, curl: "VI",
          hairline: "bellShaped", density: 153, recession: 7,
        },
        browPair: {
          left: { color: "gray", thickness: 0.95, density: 0.7 },
          right: { color: "gray", thickness: 0.95, density: 0.7 },
        },
        lashPair: {
          left: { color: "gray", length: 7.7 },
          right: { color: "gray", length: 7.7 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  karim: {
    name: "Karim", massKg: 88,
    parameters: {
      body: {
        ageYears: 66,
        anatomy: {
          sex: "male", stature: 1739, bodyFatPercentage: 29, inseam: 741,
          biacromialBreadth: 409, bideltoidBreadth: 483, bicristalBreadth: 281, kneeBreadth: 101,
          chestCircumference: 1080, underbustCircumference: 1020,
          waistCircumference: 1015, hipCircumference: 1021,
          neckCircumference: 417, neckBaseCircumference: 458,
          chestBreadth: 351, chestDepth: 268, waistBreadth: 337, waistDepth: 299,
          hipBreadth: 357, buttockDepth: 278,
          upperArmLength: 341, forearmLength: 268, elbowCircumference: 285, forearmCircumference: 293,
          upperArmCircumference: 338, wristCircumference: 182, handCircumference: 220,
          thighCircumference: 574, kneeCircumference: 398, calfCircumference: 392,
        },
      },
      head: {
        length: 200, cephalicIndex: 78, circumference: 582, height: 236,
        faceHeight: 128, faceWidth: 146, mandibularWidth: 114, minimumFrontalWidth: 113,
        mouthOpening: 52, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 5,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -7, submentalInclination: 29,
        corneaBehindNasion: 9, upperLipProtrusion: 1.7, lowerLipProtrusion: 0.9, upperLipHeight: 26,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 29, palpebralFissureHeight: 8.4, canthalTilt: -0.5, creaseHeight: 5, creaseDepth: 0.2 },
            right: { palpebralFissureLength: 29, palpebralFissureHeight: 8.4, canthalTilt: -0.5, creaseHeight: 5, creaseDepth: 0.2 },
          },
          intercanthalWidth: 33,
          nose: { width: 40, height: 61, protrusion: 22 },
          mouth: { width: 57, upperVermilionHeight: 6, lowerVermilionHeight: 7 },
        },
        earPair: {
          left: { length: 74, breadth: 37, protrusion: 24 },
          right: { length: 74, breadth: 37, protrusion: 24 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 194, handBreadth: 93, palmLength: 117, thumbLength: 63 },
          right: { handLength: 194, handBreadth: 93, palmLength: 117, thumbLength: 63 },
        },
        feet: {
          left: { footLength: 267, footBreadth: 106, ankleHeight: 68 },
          right: { footLength: 267, footBreadth: 106, ankleHeight: 68 },
        },
      },
      pigmentation: { melanin: 0.135, eumelaninShare: 0.77, haemoglobin: 0.015, iris: "hazel" },
      appearance: {
        skin: { oiliness: 0.4, wrinkles: 0.57, flush: 0.5, eyeShade: 0.59, pores: 0.68 },
        hair: {
          style: "short", color: "gray", length: 45, curl: "III",
          hairline: "mShaped", density: 104, recession: 25,
        },
        browPair: {
          left: { color: "gray", thickness: 1.25, density: 0.84 },
          right: { color: "gray", thickness: 1.25, density: 0.84 },
        },
        lashPair: {
          left: { color: "gray", length: 7.3 },
          right: { color: "gray", length: 7.3 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  keiko: {
    name: "Keiko", massKg: 52,
    parameters: {
      body: {
        ageYears: 81,
        anatomy: {
          sex: "female", stature: 1518, bodyFatPercentage: 31, inseam: 625,
          biacromialBreadth: 344, bideltoidBreadth: 396, bicristalBreadth: 280, kneeBreadth: 87,
          chestCircumference: 853, underbustCircumference: 739,
          waistCircumference: 793, hipCircumference: 920,
          neckCircumference: 304, neckBaseCircumference: 338,
          chestBreadth: 286, chestDepth: 224, waistBreadth: 271, waistDepth: 227,
          hipBreadth: 336, buttockDepth: 228,
          upperArmLength: 296, forearmLength: 222, elbowCircumference: 225, forearmCircumference: 221,
          upperArmCircumference: 249, wristCircumference: 146, handCircumference: 171,
          thighCircumference: 486, kneeCircumference: 340, calfCircumference: 323,
        },
      },
      head: {
        length: 180, cephalicIndex: 86, circumference: 544, height: 211,
        faceHeight: 107, faceWidth: 135, mandibularWidth: 100, minimumFrontalWidth: 107,
        mouthOpening: 46, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 2,
        subnasaleAheadOfGlabella: 3, pogonionAheadOfGlabella: -8, submentalInclination: 26,
        corneaBehindNasion: 5, upperLipProtrusion: 1.5, lowerLipProtrusion: 1, upperLipHeight: 23,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 26.7, palpebralFissureHeight: 8.1, canthalTilt: 2, creaseHeight: 2.7, creaseDepth: 0.1 },
            right: { palpebralFissureLength: 26.7, palpebralFissureHeight: 8.1, canthalTilt: 2, creaseHeight: 2.7, creaseDepth: 0.1 },
          },
          intercanthalWidth: 34,
          nose: { width: 35, height: 49, protrusion: 15.5 },
          mouth: { width: 49, upperVermilionHeight: 5, lowerVermilionHeight: 6.7 },
        },
        earPair: {
          left: { length: 67, breadth: 34, protrusion: 19 },
          right: { length: 67, breadth: 34, protrusion: 19 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 160, handBreadth: 70, palmLength: 97, thumbLength: 50 },
          right: { handLength: 160, handBreadth: 70, palmLength: 97, thumbLength: 50 },
        },
        feet: {
          left: { footLength: 225, footBreadth: 87, ankleHeight: 56 },
          right: { footLength: 225, footBreadth: 87, ankleHeight: 56 },
        },
      },
      pigmentation: { melanin: 0.034, eumelaninShare: 0.66, haemoglobin: 0.007, iris: "brown" },
      appearance: {
        skin: { oiliness: 0.27, wrinkles: 0.82, flush: 0.51, eyeShade: 0.67, pores: 0.42 },
        hair: {
          style: "bob", color: "white", length: 161, curl: "II",
          hairline: "round", density: 119, recession: 8,
        },
        browPair: {
          left: { color: "gray", thickness: 0.78, density: 0.58 },
          right: { color: "gray", thickness: 0.78, density: 0.58 },
        },
        lashPair: {
          left: { color: "gray", length: 6.9 },
          right: { color: "gray", length: 6.9 },
        },
        underwear: { bottom: "briefs", top: "bra", color: "#526279" },
      },
    },
  },
  ravi: {
    name: "Ravi", massKg: 66,
    parameters: {
      body: {
        ageYears: 78,
        anatomy: {
          sex: "male", stature: 1692, bodyFatPercentage: 22, inseam: 726,
          biacromialBreadth: 378, bideltoidBreadth: 438, bicristalBreadth: 269, kneeBreadth: 97,
          chestCircumference: 941, underbustCircumference: 888,
          waistCircumference: 893, hipCircumference: 938,
          neckCircumference: 362, neckBaseCircumference: 406,
          chestBreadth: 305, chestDepth: 230, waistBreadth: 304, waistDepth: 256,
          hipBreadth: 331, buttockDepth: 245,
          upperArmLength: 333, forearmLength: 254, elbowCircumference: 255, forearmCircumference: 265,
          upperArmCircumference: 280, wristCircumference: 163, handCircumference: 204,
          thighCircumference: 501, kneeCircumference: 367, calfCircumference: 343,
        },
      },
      head: {
        length: 191, cephalicIndex: 80, circumference: 564, height: 225,
        faceHeight: 119, faceWidth: 139, mandibularWidth: 108, minimumFrontalWidth: 109,
        mouthOpening: 49, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 5,
        subnasaleAheadOfGlabella: 3, pogonionAheadOfGlabella: -5, submentalInclination: 23,
        corneaBehindNasion: 7, upperLipProtrusion: 2, lowerLipProtrusion: 1.5, upperLipHeight: 24,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 28.5, palpebralFissureHeight: 8.7, canthalTilt: -1, creaseHeight: 4.5, creaseDepth: 0.17 },
            right: { palpebralFissureLength: 28.5, palpebralFissureHeight: 8.7, canthalTilt: -1, creaseHeight: 4.5, creaseDepth: 0.17 },
          },
          intercanthalWidth: 33,
          nose: { width: 39, height: 58, protrusion: 21 },
          mouth: { width: 55, upperVermilionHeight: 5.7, lowerVermilionHeight: 7.3 },
        },
        earPair: {
          left: { length: 72, breadth: 35, protrusion: 23 },
          right: { length: 72, breadth: 35, protrusion: 23 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 187, handBreadth: 87, palmLength: 112, thumbLength: 59 },
          right: { handLength: 187, handBreadth: 87, palmLength: 112, thumbLength: 59 },
        },
        feet: {
          left: { footLength: 254, footBreadth: 99, ankleHeight: 66 },
          right: { footLength: 254, footBreadth: 99, ankleHeight: 66 },
        },
      },
      pigmentation: { melanin: 0.195, eumelaninShare: 0.77, haemoglobin: 0.012, iris: "darkBrown" },
      appearance: {
        skin: { oiliness: 0.38, wrinkles: 0.77, flush: 0.41, eyeShade: 0.72, pores: 0.74 },
        hair: {
          style: "crop", color: "white", length: 23, curl: "IV",
          hairline: "mShaped", density: 80, recession: 31,
        },
        browPair: {
          left: { color: "gray", thickness: 1.19, density: 0.76 },
          right: { color: "gray", thickness: 1.19, density: 0.76 },
        },
        lashPair: {
          left: { color: "gray", length: 6.7 },
          right: { color: "gray", length: 6.7 },
        },
        underwear: { bottom: "boxerBriefs", top: "none", color: "#526279" },
      },
    },
  },
  eli: {
    name: "Eli", massKg: 30,
    parameters: {
      body: {
        ageYears: 8,
        anatomy: {
          sex: "male", stature: 1324, bodyFatPercentage: 18, inseam: 550,
          biacromialBreadth: 290, bideltoidBreadth: 334, bicristalBreadth: 202, kneeBreadth: 73,
          chestCircumference: 654, underbustCircumference: 631,
          waistCircumference: 596, hipCircumference: 680,
          neckCircumference: 273, neckBaseCircumference: 307,
          chestBreadth: 225, chestDepth: 173, waistBreadth: 201, waistDepth: 172,
          hipBreadth: 237, buttockDepth: 180,
          upperArmLength: 247, forearmLength: 191, elbowCircumference: 187, forearmCircumference: 183,
          upperArmCircumference: 207, wristCircumference: 132, handCircumference: 149,
          thighCircumference: 384, kneeCircumference: 284, calfCircumference: 274,
        },
      },
      head: {
        length: 177, cephalicIndex: 82, circumference: 523, height: 199,
        faceHeight: 97, faceWidth: 124, mandibularWidth: 90, minimumFrontalWidth: 100,
        mouthOpening: 44, mandibularLaterotrusion: 8, glabellaAheadOfNasion: 2,
        subnasaleAheadOfGlabella: 4, pogonionAheadOfGlabella: -8, submentalInclination: 23,
        corneaBehindNasion: 3, upperLipProtrusion: 2.4, lowerLipProtrusion: 1.7, upperLipHeight: 17,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 27, palpebralFissureHeight: 10, canthalTilt: 4, creaseHeight: 2.5, creaseDepth: 0.1 },
            right: { palpebralFissureLength: 27, palpebralFissureHeight: 10, canthalTilt: 4, creaseHeight: 2.5, creaseDepth: 0.1 },
          },
          intercanthalWidth: 30,
          nose: { width: 29, height: 40, protrusion: 12 },
          mouth: { width: 41, upperVermilionHeight: 6, lowerVermilionHeight: 8 },
        },
        earPair: {
          left: { length: 54, breadth: 28, protrusion: 17 },
          right: { length: 54, breadth: 28, protrusion: 17 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 144, handBreadth: 63, palmLength: 85, thumbLength: 44 },
          right: { handLength: 144, handBreadth: 63, palmLength: 85, thumbLength: 44 },
        },
        feet: {
          left: { footLength: 202, footBreadth: 77, ankleHeight: 50 },
          right: { footLength: 202, footBreadth: 77, ankleHeight: 50 },
        },
      },
    },
  },
  mai: {
    name: "Mai", massKg: 38,
    parameters: {
      body: {
        ageYears: 10,
        anatomy: {
          sex: "female", stature: 1417, bodyFatPercentage: 23, inseam: 611,
          biacromialBreadth: 314, bideltoidBreadth: 362, bicristalBreadth: 227, kneeBreadth: 79,
          chestCircumference: 718, underbustCircumference: 658,
          waistCircumference: 630, hipCircumference: 777,
          neckCircumference: 279, neckBaseCircumference: 309,
          chestBreadth: 226, chestDepth: 185, waistBreadth: 215, waistDepth: 180,
          hipBreadth: 280, buttockDepth: 195,
          upperArmLength: 266, forearmLength: 202, elbowCircumference: 193, forearmCircumference: 198,
          upperArmCircumference: 222, wristCircumference: 136, handCircumference: 155,
          thighCircumference: 442, kneeCircumference: 304, calfCircumference: 310,
        },
      },
      head: {
        length: 175, cephalicIndex: 85, circumference: 526, height: 201,
        faceHeight: 99, faceWidth: 126, mandibularWidth: 92, minimumFrontalWidth: 101,
        mouthOpening: 45, mandibularLaterotrusion: 8, glabellaAheadOfNasion: 2,
        subnasaleAheadOfGlabella: 3, pogonionAheadOfGlabella: -7, submentalInclination: 21,
        corneaBehindNasion: 4, upperLipProtrusion: 2, lowerLipProtrusion: 1.6, upperLipHeight: 18,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 27.5, palpebralFissureHeight: 10.4, canthalTilt: 5, creaseHeight: 1.5, creaseDepth: 0.08 },
            right: { palpebralFissureLength: 27.5, palpebralFissureHeight: 10.4, canthalTilt: 5, creaseHeight: 1.5, creaseDepth: 0.08 },
          },
          intercanthalWidth: 31,
          nose: { width: 30, height: 43, protrusion: 13 },
          mouth: { width: 43, upperVermilionHeight: 6.5, lowerVermilionHeight: 8 },
        },
        earPair: {
          left: { length: 55, breadth: 29, protrusion: 16 },
          right: { length: 55, breadth: 29, protrusion: 16 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 151, handBreadth: 65, palmLength: 90, thumbLength: 46 },
          right: { handLength: 151, handBreadth: 65, palmLength: 90, thumbLength: 46 },
        },
        feet: {
          left: { footLength: 216, footBreadth: 81, ankleHeight: 52 },
          right: { footLength: 216, footBreadth: 81, ankleHeight: 52 },
        },
      },
    },
  },
  alex: {
    name: "Alex", massKg: 60,
    parameters: {
      body: {
        ageYears: 14,
        anatomy: {
          sex: "male", stature: 1710, bodyFatPercentage: 16, inseam: 762,
          biacromialBreadth: 373, bideltoidBreadth: 432, bicristalBreadth: 257, kneeBreadth: 93,
          chestCircumference: 866, underbustCircumference: 819,
          waistCircumference: 743, hipCircumference: 904,
          neckCircumference: 349, neckBaseCircumference: 389,
          chestBreadth: 295, chestDepth: 223, waistBreadth: 259, waistDepth: 207,
          hipBreadth: 322, buttockDepth: 233,
          upperArmLength: 322, forearmLength: 251, elbowCircumference: 246, forearmCircumference: 255,
          upperArmCircumference: 284, wristCircumference: 162, handCircumference: 194,
          thighCircumference: 516, kneeCircumference: 353, calfCircumference: 344,
        },
      },
      head: {
        length: 191, cephalicIndex: 80, circumference: 557, height: 223,
        faceHeight: 114, faceWidth: 137, mandibularWidth: 102, minimumFrontalWidth: 107,
        mouthOpening: 51, mandibularLaterotrusion: 10, glabellaAheadOfNasion: 4,
        subnasaleAheadOfGlabella: 5, pogonionAheadOfGlabella: -4, submentalInclination: 18,
        corneaBehindNasion: 5, upperLipProtrusion: 3, lowerLipProtrusion: 2, upperLipHeight: 20,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30, palpebralFissureHeight: 10.5, canthalTilt: 3, creaseHeight: 3.8, creaseDepth: 0.14 },
            right: { palpebralFissureLength: 30, palpebralFissureHeight: 10.5, canthalTilt: 3, creaseHeight: 3.8, creaseDepth: 0.14 },
          },
          intercanthalWidth: 33,
          nose: { width: 35, height: 51, protrusion: 17 },
          mouth: { width: 50, upperVermilionHeight: 7, lowerVermilionHeight: 9 },
        },
        earPair: {
          left: { length: 62, breadth: 31, protrusion: 19 },
          right: { length: 62, breadth: 31, protrusion: 19 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 184, handBreadth: 84, palmLength: 110, thumbLength: 58 },
          right: { handLength: 184, handBreadth: 84, palmLength: 110, thumbLength: 58 },
        },
        feet: {
          left: { footLength: 265, footBreadth: 97, ankleHeight: 65 },
          right: { footLength: 265, footBreadth: 97, ankleHeight: 65 },
        },
      },
    },
  },
  ada: {
    name: "Ada", massKg: 59,
    parameters: {
      body: {
        ageYears: 16,
        anatomy: {
          sex: "female", stature: 1623, bodyFatPercentage: 25, inseam: 715,
          biacromialBreadth: 358, bideltoidBreadth: 409, bicristalBreadth: 274, kneeBreadth: 89,
          chestCircumference: 865, underbustCircumference: 744,
          waistCircumference: 703, hipCircumference: 958,
          neckCircumference: 301, neckBaseCircumference: 338,
          chestBreadth: 289, chestDepth: 223, waistBreadth: 249, waistDepth: 190,
          hipBreadth: 351, buttockDepth: 238,
          upperArmLength: 311, forearmLength: 229, elbowCircumference: 225, forearmCircumference: 226,
          upperArmCircumference: 264, wristCircumference: 148, handCircumference: 179,
          thighCircumference: 544, kneeCircumference: 345, calfCircumference: 348,
        },
      },
      head: {
        length: 183, cephalicIndex: 81, circumference: 542, height: 214,
        faceHeight: 108, faceWidth: 133, mandibularWidth: 97, minimumFrontalWidth: 103,
        mouthOpening: 49, mandibularLaterotrusion: 9, glabellaAheadOfNasion: 2,
        subnasaleAheadOfGlabella: 6, pogonionAheadOfGlabella: -4, submentalInclination: 20,
        corneaBehindNasion: 4, upperLipProtrusion: 3.5, lowerLipProtrusion: 2.7, upperLipHeight: 19,
        face: {
          eyePair: {
            left: { palpebralFissureLength: 30.5, palpebralFissureHeight: 11, canthalTilt: 5, creaseHeight: 3, creaseDepth: 0.12 },
            right: { palpebralFissureLength: 30.5, palpebralFissureHeight: 11, canthalTilt: 5, creaseHeight: 3, creaseDepth: 0.12 },
          },
          intercanthalWidth: 34,
          nose: { width: 37, height: 48, protrusion: 16 },
          mouth: { width: 51, upperVermilionHeight: 8.5, lowerVermilionHeight: 10 },
        },
        earPair: {
          left: { length: 58, breadth: 30, protrusion: 18 },
          right: { length: 58, breadth: 30, protrusion: 18 },
        },
      },
      extremities: {
        hands: {
          left: { handLength: 171, handBreadth: 75, palmLength: 103, thumbLength: 52 },
          right: { handLength: 171, handBreadth: 75, palmLength: 103, thumbLength: 52 },
        },
        feet: {
          left: { footLength: 238, footBreadth: 92, ankleHeight: 58 },
          right: { footLength: 238, footBreadth: 92, ankleHeight: 58 },
        },
      },
    },
  },
};
