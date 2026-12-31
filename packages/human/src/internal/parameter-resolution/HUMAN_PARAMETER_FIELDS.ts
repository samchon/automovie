import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { readHumanHairDesign } from "../hair-style/readHumanHairDesign";
import { HUMAN_PARAMETER_DENTITION } from "./HUMAN_PARAMETER_DENTITION";
import { HUMAN_PARAMETER_EYE } from "./HUMAN_PARAMETER_EYE";
import { HUMAN_PARAMETER_HAIR_COLOR } from "./HUMAN_PARAMETER_HAIR_COLOR";
import { HUMAN_PARAMETER_IRIS } from "./HUMAN_PARAMETER_IRIS";
import { HUMAN_PARAMETER_POSTURE } from "./HUMAN_PARAMETER_POSTURE";
import { HUMAN_PARAMETER_SKIN_MARK } from "./HUMAN_PARAMETER_SKIN_MARK";
import { HUMAN_SKIN_MARK_FORMS } from "./HUMAN_SKIN_MARK_FORMS";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanBodyParameterConstraints } from "./humanBodyParameterConstraints";
import { humanDentitionParameterConstraints } from "./humanDentitionParameterConstraints";
import { humanHeadParameterConstraints } from "./humanHeadParameterConstraints";
import { humanParameterPair } from "./humanParameterPair";
import { readHumanAttachmentSelection } from "./readHumanAttachmentSelection";
import { readHumanDesignTargets } from "./readHumanDesignTargets";
import { readHumanEarSelection } from "./readHumanEarSelection";
import { readHumanFeatureSelection } from "./readHumanFeatureSelection";
import { readHumanJointRanges } from "./readHumanJointRanges";
import { readHumanSectionSelection } from "./readHumanSectionSelection";
import { readHumanTusks } from "./readHumanTusks";

/**
 * Neutral JSON grammar in author field order.
 *
 * The type requires every field of the author type exactly once, so a new field
 * does not compile until its kind stands here. A measure states its sign alone. A
 * range stands only where the meaning of the field bounds it, such as an angle or a
 * share. How usual a measure is follows from the surveys
 * (`noteUnusualHumanMeasures`), and which measures go together from the relations.
 */
export const HUMAN_PARAMETER_FIELDS: IHumanParameterLayout<
  IAutoMovieHumanParameters
> = {
  body: {
    type: "group", fields: {
      anatomy: {
        check: humanBodyParameterConstraints,
        type: "group", fields: {
          sex: { type: "choice", values: { female: true, male: true }, optional: true },
          stature: { type: "measure", sign: "positive", optional: true },
          chestCircumference: { type: "measure", sign: "positive", optional: true },
          underbustCircumference: { type: "measure", sign: "positive", optional: true },
          waistCircumference: { type: "measure", sign: "positive", optional: true },
          rectusAbdominisThickness: { type: "measure", sign: "positive", optional: true },
          abdominalSubcutaneousFatThickness: { type: "measure", sign: "positive", optional: true },
          breastBaseWidth: { type: "measure", sign: "positive", optional: true },
          breastFoldHeight: { type: "measure", sign: "positive", optional: true },
          breastProjection: { type: "measure", sign: "positive", optional: true },
          breastUpperFullness: { type: "range", min: 0, max: 100, unit: "percent", optional: true },
          breastSag: { type: "measure", sign: "unsigned", optional: true },
          trapeziusSlope: { type: "range", min: 0, max: 90, unit: "degree", optional: true },
          deltoidHeight: { type: "measure", sign: "positive", optional: true },
          glutealFoldLength: { type: "measure", sign: "positive", optional: true },
          highHipCircumference: { type: "measure", sign: "positive", optional: true },
          hipCircumference: { type: "measure", sign: "positive", optional: true },
          neckBaseCircumference: { type: "measure", sign: "positive", optional: true },
          neckCircumference: { type: "measure", sign: "positive", optional: true },
          bustPointWidth: { type: "measure", sign: "positive", optional: true },
          backNeckToWaist: { type: "measure", sign: "positive", optional: true },
          acrossBackShoulderWidth: { type: "measure", sign: "positive", optional: true },
          sideNeckToBustPoint: { type: "measure", sign: "positive", optional: true },
          upperArmLength: { type: "measure", sign: "positive", optional: true },
          forearmLength: { type: "measure", sign: "positive", optional: true },
          upperArmCircumference: { type: "measure", sign: "positive", optional: true },
          axillaryArmCircumference: { type: "measure", sign: "positive", optional: true },
          elbowCircumference: { type: "measure", sign: "positive", optional: true },
          forearmCircumference: { type: "measure", sign: "positive", optional: true },
          wristCircumference: { type: "measure", sign: "positive", optional: true },
          forearmBreadth: { type: "measure", sign: "positive", optional: true },
          forearmDepth: { type: "measure", sign: "positive", optional: true },
          wristSkinBreadth: { type: "measure", sign: "positive", optional: true },
          wristDepth: { type: "measure", sign: "positive", optional: true },
          handCircumference: { type: "measure", sign: "positive", optional: true },
          inseam: { type: "measure", sign: "positive", optional: true },
          thighCircumference: { type: "measure", sign: "positive", optional: true },
          lowerThighCircumference: { type: "measure", sign: "positive", optional: true },
          kneeCircumference: { type: "measure", sign: "positive", optional: true },
          calfCircumference: { type: "measure", sign: "positive", optional: true },
          biacromialBreadth: { type: "measure", sign: "positive", optional: true },
          acromialHeight: { type: "measure", sign: "positive", optional: true },
          cervicaleHeight: { type: "measure", sign: "positive", optional: true },
          sideNeckPointHeight: { type: "measure", sign: "positive", optional: true },
          suprasternaleHeight: { type: "measure", sign: "positive", optional: true },
          axillaHeight: { type: "measure", sign: "positive", optional: true },
          chestBreadth: { type: "measure", sign: "positive", optional: true },
          chestDepth: { type: "measure", sign: "positive", optional: true },
          waistHeight: { type: "measure", sign: "positive", optional: true },
          waistBreadth: { type: "measure", sign: "positive", optional: true },
          waistDepth: { type: "measure", sign: "positive", optional: true },
          hipBreadth: { type: "measure", sign: "positive", optional: true },
          buttockDepth: { type: "measure", sign: "positive", optional: true },
          buttockHeight: { type: "measure", sign: "positive", optional: true },
          bideltoidBreadth: { type: "measure", sign: "positive", optional: true },
          bicristalBreadth: { type: "measure", sign: "positive", optional: true },
          elbowBreadth: { type: "measure", sign: "positive", optional: true },
          wristBreadth: { type: "measure", sign: "positive", optional: true },
          kneeBreadth: { type: "measure", sign: "positive", optional: true },
          bimalleolarBreadth: { type: "measure", sign: "positive", optional: true },
          ankleCircumference: { type: "measure", sign: "positive", optional: true },
          heelBreadth: { type: "measure", sign: "positive", optional: true },
          ballOfFootLength: { type: "measure", sign: "positive", optional: true },
          ballOfFootCircumference: { type: "measure", sign: "positive", optional: true },
          heelAnkleCircumference: { type: "measure", sign: "positive", optional: true },
          glutealFurrowHeight: { type: "measure", sign: "positive", optional: true },
          midpatellaHeight: { type: "measure", sign: "positive", optional: true },
          calfHeight: { type: "measure", sign: "positive", optional: true },
          crotchLength: { type: "measure", sign: "positive", optional: true },
          posteriorCrotchLength: { type: "measure", sign: "positive", optional: true },
          kyphoticAngle: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
          lordoticAngle: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
          craniovertebralAngle: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
          hipForward: { type: "measure", sign: "signed", optional: true },
          cervicaleForward: { type: "measure", sign: "signed", optional: true },
          thumbBreadth: { type: "measure", sign: "positive", optional: true },
          bodyFatPercentage: { type: "range", min: 0, max: 100, unit: "percent", optional: true },
        },
      },
      ageYears: { type: "range", min: 0, max: Number.MAX_SAFE_INTEGER, integer: true, optional: true },
      posture: HUMAN_PARAMETER_POSTURE,
      jointRanges: { type: "record", optional: true, read: readHumanJointRanges },
    },
  },
  head: {
    check: humanHeadParameterConstraints,
    type: "group", fields: {
      length: { type: "measure", sign: "positive" },
      cephalicIndex: { type: "measure", sign: "positive", unit: "percent" },
      circumference: { type: "measure", sign: "positive" },
      height: { type: "measure", sign: "positive" },
      faceHeight: { type: "measure", sign: "positive" },
      faceWidth: { type: "measure", sign: "positive" },
      mandibularWidth: { type: "measure", sign: "positive" },
      jawAheadOfTragion: { type: "measure", sign: "signed", optional: true },
      jawBelowTragion: { type: "measure", sign: "signed", optional: true },
      minimumFrontalWidth: { type: "measure", sign: "positive" },
      mouthOpening: { type: "measure", sign: "positive" },
      mandibularLaterotrusion: { type: "measure", sign: "unsigned" },
      mandibularProtrusion: { type: "measure", sign: "unsigned", optional: true },
      bitragionMentonArc: { type: "measure", sign: "positive", optional: true },
      bitragionSubnasaleArc: { type: "measure", sign: "positive", optional: true },
      cheekHeight: { type: "measure", sign: "positive", optional: true },
      cheekProminence: { type: "measure", sign: "positive", optional: true },
      chinWidth: { type: "measure", sign: "positive", optional: true },
      browProjection: { type: "measure", sign: "signed", optional: true },
      bridgeBreadth: { type: "measure", sign: "positive", optional: true },
      cheekFullness: { type: "measure", sign: "signed", optional: true },
      submentalInclination: { type: "range", min: -90, max: 90, unit: "degree", optional: true },
      subnasaleAheadOfGlabella: { type: "measure", sign: "signed", optional: true },
      glabellaAheadOfNasion: { type: "measure", sign: "signed", optional: true },
      glabellaAboveNasion: { type: "measure", sign: "signed", optional: true },
      pogonionAheadOfGlabella: { type: "measure", sign: "signed", optional: true },
      pogonionAboveMenton: { type: "measure", sign: "unsigned", optional: true },
      tragionNasionDepth: { type: "measure", sign: "positive", optional: true },
      tragionSubnasaleDepth: { type: "measure", sign: "positive", optional: true },
      tragionGnathionDepth: { type: "measure", sign: "positive", optional: true },
      upperLipProtrusion: { type: "measure", sign: "signed", optional: true },
      lowerLipProtrusion: { type: "measure", sign: "signed", optional: true },
      bitragionBreadth: { type: "measure", sign: "positive", optional: true },
      nasalBridgeLength: { type: "measure", sign: "positive", optional: true },
      exocanthionBelowNasion: { type: "measure", sign: "signed", optional: true },
      interpupillaryDistance: { type: "measure", sign: "positive", optional: true },
      corneaBehindNasion: { type: "measure", sign: "signed", optional: true },
      tragionTopOfHead: { type: "measure", sign: "positive", optional: true },
      upperFacialHeight: { type: "measure", sign: "positive", optional: true },
      upperLipHeight: { type: "measure", sign: "positive", optional: true },
      bitragionCoronalArc: { type: "measure", sign: "positive", optional: true },
      cervicalArrowApexBehindTragion: { type: "measure", sign: "unsigned", optional: true },
      cervicalArrowApexBelowTragion: { type: "measure", sign: "unsigned", optional: true },
      face: {
        type: "group", fields: {
          eyePair: humanParameterPair({
            palpebralFissureLength: { type: "measure", sign: "positive" },
            palpebralFissureHeight: { type: "measure", sign: "positive" },
            canthalTilt: { type: "range", min: -90, max: 90, unit: "degree", optional: true },
            creaseHeight: { type: "measure", sign: "unsigned", optional: true },
            creaseDepth: { type: "measure", sign: "unsigned", optional: true },
          }),
          eyeGlobe: {
            type: "group", optional: true, fields: humanParameterPair({
              diameter: { type: "measure", sign: "positive", optional: true },
              axialLength: { type: "measure", sign: "positive", optional: true },
              cornealRadius: { type: "measure", sign: "positive", optional: true },
              irisDiameter: { type: "measure", sign: "positive", optional: true },
              pupilDiameter: { type: "measure", sign: "positive", optional: true },
            }).fields,
          },
          eyeTurn: {
            type: "group", optional: true, fields: {
              down: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
              up: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
              outer: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
              inner: { type: "range", min: 0, max: 180, unit: "degree", optional: true },
            },
          },
          intercanthalWidth: { type: "measure", sign: "positive" },
          nose: {
            type: "group", fields: {
              width: { type: "measure", sign: "positive" },
              height: { type: "measure", sign: "positive" },
              protrusion: { type: "measure", sign: "positive" },
              nostrilLength: { type: "measure", sign: "positive", optional: true },
              nostrilBreadth: { type: "measure", sign: "positive", optional: true },
              nostrilAngle: { type: "range", min: -90, max: 90, unit: "degree", optional: true },
            },
          },
          mouth: {
            type: "group", fields: {
              width: { type: "measure", sign: "positive" },
              upperVermilionHeight: { type: "measure", sign: "positive" },
              lowerVermilionHeight: { type: "measure", sign: "positive" },
              cupidsBowHeight: { type: "measure", sign: "unsigned", optional: true },
              commissureDrop: { type: "measure", sign: "signed", optional: true },
              tubercleHeight: { type: "measure", sign: "unsigned", optional: true },
              dentition: {
                check: humanDentitionParameterConstraints,
                type: "group",
                optional: true,
                fields: HUMAN_PARAMETER_DENTITION,
              },
            },
          },
          gains: {
            type: "record", optional: true,
            read: (
              input: unknown,
              path: string,
              errors: IAutoMovieHumanError[],
            ): unknown =>
              copyHumanParameterForm(input, { named: "number" }, path, errors),
          },
        },
      },
      earPair: humanParameterPair({
        length: { type: "measure", sign: "positive" },
        breadth: { type: "measure", sign: "positive" },
        protrusion: { type: "measure", sign: "unsigned" },
        lobuleLength: { type: "measure", sign: "positive", optional: true },
        conchaLength: { type: "measure", sign: "positive", optional: true },
        conchaBreadth: { type: "measure", sign: "positive", optional: true },
        conchaDepth: { type: "measure", sign: "positive", optional: true },
        helixWidth: { type: "measure", sign: "positive", optional: true },
        scaphaWidth: { type: "measure", sign: "positive", optional: true },
        antihelixWidth: { type: "measure", sign: "positive", optional: true },
        attachmentDrop: { type: "measure", sign: "positive", optional: true },
        plateThickness: { type: "measure", sign: "positive", optional: true },
      }),
    },
  },
  extremities: {
    type: "group", optional: true, fields: {
      hands: {
        ...humanParameterPair({
          handLength: { type: "measure", sign: "positive" },
          handBreadth: { type: "measure", sign: "positive" },
          palmLength: { type: "measure", sign: "positive" },
          thumbLength: { type: "measure", sign: "positive" },
          indexFingerLength: { type: "measure", sign: "positive", optional: true },
          ringFingerLength: { type: "measure", sign: "positive", optional: true },
          littleFingerLength: { type: "measure", sign: "positive", optional: true },
          thumbGirth: { type: "measure", sign: "positive", optional: true },
          indexFingerGirth: { type: "measure", sign: "positive", optional: true },
          middleFingerGirth: { type: "measure", sign: "positive", optional: true },
          ringFingerGirth: { type: "measure", sign: "positive", optional: true },
          littleFingerGirth: { type: "measure", sign: "positive", optional: true },
        }), optional: true,
      },
      feet: {
        ...humanParameterPair({
          ankleHeight: { type: "measure", sign: "positive" },
          footLength: { type: "measure", sign: "positive" },
          footBreadth: { type: "measure", sign: "positive" },
        }), optional: true,
      },
      arms: {
        ...humanParameterPair({
          upperArmLength: { type: "measure", sign: "positive", optional: true },
          forearmLength: { type: "measure", sign: "positive", optional: true },
        }), optional: true,
      },
      legs: {
        ...humanParameterPair({
          inseam: { type: "measure", sign: "positive", optional: true },
          midpatellaHeight: { type: "measure", sign: "positive", optional: true },
        }), optional: true,
      },
    },
  },
  appearance: {
    type: "group", optional: true, fields: {
      attachments: { type: "record", optional: true, independent: true, read: readHumanAttachmentSelection },
      skin: {
        type: "group", fields: {
          oiliness: { type: "range", min: 0, max: 1 },
          wrinkles: { type: "range", min: 0, max: 1 },
          seed: { type: "range", min: 0, max: 0xffffffff, integer: true, optional: true },
          paint: {
            type: "group", optional: true, fields: {
              base: {
                type: "record", optional: true,
                read: (
                  input: unknown,
                  path: string,
                  errors: IAutoMovieHumanError[],
                ): unknown =>
                  copyHumanParameterForm(input, HUMAN_SKIN_MARK_FORMS.color, path, errors),
              },
              undertone: {
                type: "record", optional: true,
                read: (
                  input: unknown,
                  path: string,
                  errors: IAutoMovieHumanError[],
                ): unknown =>
                  copyHumanParameterForm(input, HUMAN_SKIN_MARK_FORMS.color, path, errors),
              },
              patterns: {
                type: "record", optional: true,
                read: (
                  input: unknown,
                  path: string,
                  errors: IAutoMovieHumanError[],
                ): unknown =>
                  copyHumanParameterForm(input, HUMAN_SKIN_MARK_FORMS.patterns, path, errors),
              },
            },
          },
          marks: {
            type: "group", optional: true, fields: {
              freckle: HUMAN_PARAMETER_SKIN_MARK, lentigo: HUMAN_PARAMETER_SKIN_MARK, mole: HUMAN_PARAMETER_SKIN_MARK,
              blemish: HUMAN_PARAMETER_SKIN_MARK, scar: HUMAN_PARAMETER_SKIN_MARK, angioma: HUMAN_PARAMETER_SKIN_MARK,
              cafeAuLait: HUMAN_PARAMETER_SKIN_MARK, portWine: HUMAN_PARAMETER_SKIN_MARK, vitiligo: HUMAN_PARAMETER_SKIN_MARK,
              melasma: HUMAN_PARAMETER_SKIN_MARK, mottling: HUMAN_PARAMETER_SKIN_MARK,
              own: {
                type: "record", optional: true,
                read: (
                  input: unknown,
                  path: string,
                  errors: IAutoMovieHumanError[],
                ): unknown =>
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
            read: (
              input: object,
              path: string,
              errors: IAutoMovieHumanError[],
            ): unknown =>
              copyHumanParameterForm(input, { fields: { diameterMm: "number", pitchMm: "number" } }, path, errors),
          },
          hairline: {
            type: "variant", values: { round: true, mShaped: true, rectangular: true, bellShaped: true, triangular: true },
            read: (
              input: object,
              path: string,
              errors: IAutoMovieHumanError[],
            ): unknown =>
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
  design: {
    type: "group", optional: true, omitEmpty: true, fields: {
      base: { type: "record", optional: true, independent: true, read: readHumanDesignTargets },
      targets: { type: "record", optional: true, independent: true, read: readHumanDesignTargets },
      pins: { type: "record", optional: true, independent: true, read: readHumanDesignTargets },
      parts: {
        type: "group", optional: true, omitEmpty: true, fields: {
          sections: { type: "record", optional: true, independent: true, read: readHumanSectionSelection },
          features: { type: "record", optional: true, independent: true, read: readHumanFeatureSelection },
          tusks: { type: "record", optional: true, independent: true, read: readHumanTusks },
          ears: {
            type: "group", optional: true, omitEmpty: true, fields: {
              left: { type: "record", optional: true, read: readHumanEarSelection },
              right: { type: "record", optional: true, read: readHumanEarSelection },
            },
          },
        },
      },
    },
  },
};
