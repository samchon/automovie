import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { readHumanHairDesign } from "../hair-style/readHumanHairDesign";
import { HUMAN_PARAMETER_DENTITION } from "./HUMAN_PARAMETER_DENTITION";
import { HUMAN_PARAMETER_EYE } from "./HUMAN_PARAMETER_EYE";
import { HUMAN_PARAMETER_HAIR_COLOR } from "./HUMAN_PARAMETER_HAIR_COLOR";
import { HUMAN_PARAMETER_IRIS } from "./HUMAN_PARAMETER_IRIS";
import { HUMAN_PARAMETER_SKIN_MARK } from "./HUMAN_PARAMETER_SKIN_MARK";
import { HUMAN_SKIN_MARK_FORMS } from "./HUMAN_SKIN_MARK_FORMS";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanBodyParameterConstraints } from "./humanBodyParameterConstraints";
import { humanHeadParameterConstraints } from "./humanHeadParameterConstraints";
import { humanParameterPair } from "./humanParameterPair";

/**
 * Neutral JSON grammar in author field order.
 *
 * The limits follow the Human schema declarations. These are individual
 * field domains. They neither predict omitted observations nor assert that a
 * particular set of measurements can be constructed together.
 */
export const HUMAN_PARAMETER_FIELDS: IHumanParameterLayout<
  Omit<IAutoMovieHumanParameters, "pose">
> = {
  body: {
    type: "group", fields: {
      anatomy: {
        check: humanBodyParameterConstraints,
        type: "group", fields: {
          sex: { type: "choice", values: { female: true, male: true }, optional: true },
          stature: { type: "range", min: 400, max: 2500, optional: true },
          chestCircumference: { type: "range", min: 180, max: 2000, optional: true },
          underbustCircumference: { type: "range", min: 150, max: 2000, optional: true },
          waistCircumference: { type: "range", min: 180, max: 2200, optional: true },
          highHipCircumference: { type: "range", min: 200, max: 2200, optional: true },
          hipCircumference: { type: "range", min: 200, max: 2200, optional: true },
          neckBaseCircumference: { type: "range", min: 150, max: 800, optional: true },
          neckCircumference: { type: "range", min: 100, max: 700, optional: true },
          bustPointWidth: { type: "range", min: 50, max: 450, optional: true },
          backNeckToWaist: { type: "range", min: 100, max: 800, optional: true },
          acrossBackShoulderWidth: { type: "range", min: 150, max: 800, optional: true },
          sideNeckToBustPoint: { type: "range", min: 80, max: 600, optional: true },
          upperArmLength: { type: "range", min: 50, max: 600, optional: true },
          forearmLength: { type: "range", min: 40, max: 500, optional: true },
          upperArmCircumference: { type: "range", min: 80, max: 800, optional: true },
          axillaryArmCircumference: { type: "range", min: 80, max: 900, optional: true },
          elbowCircumference: { type: "range", min: 80, max: 600, optional: true },
          forearmCircumference: { type: "range", min: 70, max: 600, optional: true },
          wristCircumference: { type: "range", min: 50, max: 300, optional: true },
          forearmBreadth: { type: "range", min: 20, max: 200, optional: true },
          forearmDepth: { type: "range", min: 15, max: 200, optional: true },
          wristSkinBreadth: { type: "range", min: 20, max: 120, optional: true },
          wristDepth: { type: "range", min: 15, max: 120, optional: true },
          handCircumference: { type: "range", min: 60, max: 400, optional: true },
          inseam: { type: "range", min: 150, max: 1300, optional: true },
          thighCircumference: { type: "range", min: 120, max: 1300, optional: true },
          lowerThighCircumference: { type: "range", min: 80, max: 900, optional: true },
          kneeCircumference: { type: "range", min: 80, max: 900, optional: true },
          calfCircumference: { type: "range", min: 90, max: 800, optional: true },
          biacromialBreadth: { type: "range", min: 200, max: 550, optional: true },
          acromialHeight: { type: "range", min: 600, max: 1900, optional: true },
          cervicaleHeight: { type: "range", min: 650, max: 2000, optional: true },
          sideNeckPointHeight: { type: "range", min: 650, max: 2000, optional: true },
          suprasternaleHeight: { type: "range", min: 600, max: 1900, optional: true },
          axillaHeight: { type: "range", min: 550, max: 1800, optional: true },
          chestBreadth: { type: "range", min: 150, max: 500, optional: true },
          chestDepth: { type: "range", min: 30, max: 700, optional: true },
          waistHeight: { type: "range", min: 150, max: 1600, optional: true },
          waistBreadth: { type: "range", min: 40, max: 800, optional: true },
          waistDepth: { type: "range", min: 30, max: 800, optional: true },
          hipBreadth: { type: "range", min: 80, max: 800, optional: true },
          buttockDepth: { type: "range", min: 30, max: 800, optional: true },
          bideltoidBreadth: { type: "range", min: 90, max: 900, optional: true },
          bicristalBreadth: { type: "range", min: 50, max: 500, optional: true },
          elbowBreadth: { type: "range", min: 35, max: 110, optional: true },
          wristBreadth: { type: "range", min: 30, max: 90, optional: true },
          kneeBreadth: { type: "range", min: 55, max: 150, optional: true },
          bimalleolarBreadth: { type: "range", min: 40, max: 110, optional: true },
          ankleCircumference: { type: "range", min: 120, max: 400, optional: true },
          heelBreadth: { type: "range", min: 35, max: 120, optional: true },
          ballOfFootLength: { type: "range", min: 100, max: 300, optional: true },
          ballOfFootCircumference: { type: "range", min: 120, max: 400, optional: true },
          heelAnkleCircumference: { type: "range", min: 180, max: 500, optional: true },
          instepLength: { type: "range", min: 90, max: 300, optional: true },
          glutealFurrowHeight: { type: "range", min: 350, max: 1200, optional: true },
          midpatellaHeight: { type: "range", min: 200, max: 800, optional: true },
          calfHeight: { type: "range", min: 150, max: 700, optional: true },
          crotchLength: { type: "range", min: 250, max: 1400, optional: true },
          posteriorCrotchLength: { type: "range", min: 120, max: 800, optional: true },
          kyphoticAngle: { type: "range", min: 10, max: 100, optional: true },
          lordoticAngle: { type: "range", min: 5, max: 90, optional: true },
          craniovertebralAngle: { type: "range", min: 10, max: 90, optional: true },
          thumbBreadth: { type: "range", min: 10, max: 40, optional: true },
          bodyFatPercentage: { type: "range", min: 3, max: 70, optional: true },
        },
      },
    },
  },
  head: {
    check: humanHeadParameterConstraints,
    type: "group", fields: {
      length: { type: "range", min: 80, max: 260 },
      cephalicIndex: { type: "range", min: 60, max: 110 },
      circumference: { type: "range", min: 300, max: 700 },
      height: { type: "range", min: 80, max: 320 },
      faceHeight: { type: "range", min: 40, max: 180 },
      faceWidth: { type: "range", min: 50, max: 200 },
      mandibularWidth: { type: "range", min: 40, max: 180 },
      minimumFrontalWidth: { type: "range", min: 50, max: 160 },
      mouthOpening: { type: "range", min: 5, max: 90 },
      mandibularLaterotrusion: { type: "range", min: 0, max: 25 },
      bitragionMentonArc: { type: "range", min: 150, max: 500, optional: true },
      bitragionSubnasaleArc: { type: "range", min: 150, max: 500, optional: true },
      submentalInclination: { type: "range", min: -30, max: 60, optional: true },
      subnasaleAheadOfGlabella: { type: "range", min: -40, max: 40, optional: true },
      glabellaAheadOfNasion: { type: "range", min: -15, max: 30, optional: true },
      glabellaAboveNasion: { type: "range", min: -10, max: 60, optional: true },
      pogonionAheadOfGlabella: { type: "range", min: -60, max: 40, optional: true },
      pogonionAboveMenton: { type: "range", min: 0, max: 60, optional: true },
      tragionNasionDepth: { type: "range", min: 70, max: 180, optional: true },
      tragionSubnasaleDepth: { type: "range", min: 70, max: 180, optional: true },
      tragionGnathionDepth: { type: "range", min: 80, max: 200, optional: true },
      upperLipProtrusion: { type: "range", min: -10, max: 20, optional: true },
      lowerLipProtrusion: { type: "range", min: -10, max: 20, optional: true },
      bitragionBreadth: { type: "range", min: 90, max: 200, optional: true },
      nasalBridgeLength: { type: "range", min: 20, max: 80, optional: true },
      exocanthionBelowNasion: { type: "range", min: -10, max: 30, optional: true },
      interpupillaryDistance: { type: "range", min: 40, max: 90, optional: true },
      corneaBehindNasion: { type: "range", min: -5, max: 30, optional: true },
      tragionTopOfHead: { type: "range", min: 80, max: 180, optional: true },
      upperFacialHeight: { type: "range", min: 40, max: 120, optional: true },
      upperLipHeight: { type: "range", min: 8, max: 40, optional: true },
      bitragionCoronalArc: { type: "range", min: 250, max: 450, optional: true },
      cervicalArrowApexBehindTragion: { type: "range", min: 0, max: 150, optional: true },
      cervicalArrowApexBelowTragion: { type: "range", min: 0, max: 150, optional: true },
      face: {
        type: "group", fields: {
          eyePair: humanParameterPair({
            palpebralFissureLength: { type: "range", min: 10, max: 50 },
            palpebralFissureHeight: { type: "range", min: 3, max: 20 },
            canthalTilt: { type: "range", min: -20, max: 30, optional: true },
            creaseHeight: { type: "range", min: 0, max: 15, optional: true },
            creaseDepth: { type: "range", min: 0, max: 5, optional: true },
          }),
          eyeGlobe: {
            type: "group", optional: true, fields: {
              diameter: { type: "range", min: 15, max: 32, optional: true },
              axialLength: { type: "range", min: 15, max: 36, optional: true },
              cornealRadius: { type: "range", min: 5, max: 12, optional: true },
              irisDiameter: { type: "range", min: 7, max: 16, optional: true },
              pupilDiameter: { type: "range", min: 1, max: 9, optional: true },
            },
          },
          intercanthalWidth: { type: "range", min: 10, max: 60 },
          nose: {
            type: "group", fields: {
              width: { type: "range", min: 10, max: 70 },
              height: { type: "range", min: 15, max: 90 },
              protrusion: { type: "range", min: 4, max: 45 },
              nostrilLength: { type: "range", min: 2, max: 30, optional: true },
              nostrilBreadth: { type: "range", min: 1, max: 20, optional: true },
              nostrilAngle: { type: "range", min: -10, max: 90, optional: true },
            },
          },
          mouth: {
            type: "group", fields: {
              width: { type: "range", min: 15, max: 90 },
              upperVermilionHeight: { type: "range", min: 1, max: 25 },
              lowerVermilionHeight: { type: "range", min: 1, max: 25 },
              cupidsBowHeight: { type: "range", min: 0, max: 8, optional: true },
              commissureDrop: { type: "range", min: -10, max: 15, optional: true },
              tubercleHeight: { type: "range", min: 0, max: 5, optional: true },
              dentition: { type: "group", optional: true, fields: HUMAN_PARAMETER_DENTITION },
            },
          },
        },
      },
      earPair: humanParameterPair({
        length: { type: "range", min: 15, max: 110 },
        breadth: { type: "range", min: 10, max: 70 },
        protrusion: { type: "range", min: 0, max: 50 },
        lobuleLength: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        conchaLength: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        conchaBreadth: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        conchaDepth: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        helixWidth: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        scaphaWidth: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        antihelixWidth: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        attachmentDrop: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
        plateThickness: { type: "range", min: Number.MIN_VALUE, max: 110, optional: true },
      }),
    },
  },
  extremities: {
    type: "group", optional: true, fields: {
      hands: {
        ...humanParameterPair({
          handLength: { type: "range", min: 40, max: 300 },
          handBreadth: { type: "range", min: 20, max: 160 },
          palmLength: { type: "range", min: 20, max: 200 },
          thumbLength: { type: "range", min: 10, max: 150 },
          indexFingerLength: { type: "range", min: 10, max: 160, optional: true },
          ringFingerLength: { type: "range", min: 10, max: 160, optional: true },
          littleFingerLength: { type: "range", min: 10, max: 160, optional: true },
        }), optional: true,
      },
      feet: {
        ...humanParameterPair({
          ankleHeight: { type: "range", min: 15, max: 150 },
          footLength: { type: "range", min: 50, max: 400 },
          footBreadth: { type: "range", min: 20, max: 180 },
        }), optional: true,
      },
      footAssembly: { type: "choice", values: { independent: true, joined: true }, optional: true },
    },
  },
  appearance: {
    type: "group", optional: true, fields: {
      skin: {
        type: "group", fields: {
          oiliness: { type: "range", min: 0, max: 1 },
          wrinkles: { type: "range", min: 0, max: 1 },
          seed: { type: "range", min: 0, max: 0xffffffff, integer: true, optional: true },
          marks: {
            type: "group", optional: true, fields: {
              freckle: HUMAN_PARAMETER_SKIN_MARK, lentigo: HUMAN_PARAMETER_SKIN_MARK, mole: HUMAN_PARAMETER_SKIN_MARK,
              blemish: HUMAN_PARAMETER_SKIN_MARK, scar: HUMAN_PARAMETER_SKIN_MARK, angioma: HUMAN_PARAMETER_SKIN_MARK,
              cafeAuLait: HUMAN_PARAMETER_SKIN_MARK, portWine: HUMAN_PARAMETER_SKIN_MARK, vitiligo: HUMAN_PARAMETER_SKIN_MARK,
              melasma: HUMAN_PARAMETER_SKIN_MARK, mottling: HUMAN_PARAMETER_SKIN_MARK,
              own: {
                type: "record", optional: true,
                read: (input: unknown, path: string, errors: IAutoMovieHumanError[]): unknown =>
                  copyHumanParameterForm(input, HUMAN_SKIN_MARK_FORMS.own, path, errors),
              },
            },
          },
          flush: { type: "range", min: 0, max: 1, optional: true },
          eyeShade: { type: "range", min: 0, max: 1, optional: true },
          pores: { type: "range", min: 0, max: 1, optional: true },
        },
      },
      hair: {
        type: "group", fields: {
          style: {
            type: "variant", values: { crop: true, short: true, bob: true }, read: readHumanHairDesign,
          },
          color: HUMAN_PARAMETER_HAIR_COLOR,
          length: { type: "range", min: 0, max: 1500 },
          curl: {
            type: "variant", values: { I: true, II: true, III: true, IV: true, V: true, VI: true, VII: true, VIII: true },
            read: (input: object, path: string, errors: IAutoMovieHumanError[]): unknown =>
              copyHumanParameterForm(input, { fields: { diameterMm: "number", pitchMm: "number" } }, path, errors),
          },
          hairline: {
            type: "variant", values: { round: true, mShaped: true, rectangular: true, bellShaped: true, triangular: true },
            read: (input: object, path: string, errors: IAutoMovieHumanError[]): unknown =>
              copyHumanParameterForm(input, { list: { fields: { bearing: "number", elevation: "number" } } }, path, errors),
          },
          density: { type: "range", min: 10, max: 400, optional: true },
          fibreUm: { type: "range", min: 20, max: 200, optional: true },
          lift: { type: "range", min: 0, max: 40, optional: true },
          recession: { type: "range", min: -20, max: 60, optional: true },
        },
      },
      browPair: humanParameterPair({
        color: HUMAN_PARAMETER_HAIR_COLOR, thickness: { type: "range", min: 0.3, max: 2, optional: true }, density: { type: "range", min: 0, max: 1, optional: true },
        lengthMm: { type: "range", min: 1, max: 30, optional: true }, gapMm: { type: "range", min: 0, max: 40, optional: true },
      }),
      lashPair: humanParameterPair({
        color: HUMAN_PARAMETER_HAIR_COLOR, length: { type: "range", min: 0, max: 15 },
        perMm: { type: "range", min: 0.5, max: 15, optional: true }, curlDeg: { type: "range", min: 0, max: 180, optional: true },
      }),
      underwear: {
        type: "group", fields: {
          bottom: {
            type: "choice", values: { none: true, briefs: true, boxerBriefs: true },
          },
          top: {
            type: "choice", values: { none: true, bra: true },
          },
          color: { type: "color" },
        },
      },
    },
  },
  pigmentation: {
    type: "group", optional: true, fields: {
      melanin: { type: "range", min: 0, max: 0.5 },
      eumelaninShare: { type: "range", min: 0, max: 1 },
      haemoglobin: { type: "range", min: 0.001, max: 0.32 },
      epidermisMm: { type: "range", min: 0.01, max: 1, optional: true },
      oxygenation: { type: "range", min: 0, max: 1, optional: true },
      iris: HUMAN_PARAMETER_IRIS,
      eyes: { type: "group", optional: true, fields: { left: HUMAN_PARAMETER_EYE, right: HUMAN_PARAMETER_EYE } },
    },
  },
};
