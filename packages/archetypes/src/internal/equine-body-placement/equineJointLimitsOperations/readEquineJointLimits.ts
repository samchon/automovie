import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquineJointLimits } from "../../../animals/AutoMovieArchetypeEquineJointLimits";

/**
 * Look up clinical horse joint-angle observations for a distal bone.
 *
 * The bone identifies its proximal joint. Right-side lookup returns the same
 * study population, with its measured side retained; it asserts no symmetry.
 * These are included landmark angles, not offsets from the model's rest pose.
 * Means, standard deviations and standing extension are not anatomical bounds.
 * Shoulder, hip and axial observations, and every local rotation limit, remain
 * unknown. Skin-marker rays also differ from the model's coarse bone bars.
 * Parameter bone: The bone whose proximal joint is being inspected.
 * Returns: Read-only source observations and explicitly unknown runtime limits.
 */
export function readEquineJointLimits(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
): AutoMovieArchetypeEquineJointLimits.IReference {
  let joint: AutoMovieArchetypeEquineJointLimits.Joint | null = null;
  switch (bone) {
    case "leftForeRadius":
    case "rightForeRadius":
      joint = "foreElbow";
      break;
    case "leftForeCannon":
    case "rightForeCannon":
      joint = "foreCarpus";
      break;
    case "leftForePastern":
    case "rightForePastern":
      joint = "foreFetlock";
      break;
    case "leftHindTibia":
    case "rightHindTibia":
      joint = "hindStifle";
      break;
    case "leftHindCannon":
    case "rightHindCannon":
      joint = "hindTarsus";
      break;
    case "leftHindPastern":
    case "rightHindPastern":
      joint = "hindFetlock";
      break;
    case "head":
    case "hindquarters":
    case "leftForeScapula":
    case "rightForeScapula":
    case "leftForeHumerus":
    case "leftHindFemur":
    case "neck":
    case "rightForeHumerus":
    case "rightHindFemur":
    case "tail":
    case "trunk":
      joint = null;
      break;
  }

  return joint === null
    ? { joint: null, observations: null, limits: null }
    : {
        joint,
        observations: OBSERVATIONS[joint].map(
          (
            row: AutoMovieArchetypeEquineJointLimits.IObservation,
          ): AutoMovieArchetypeEquineJointLimits.IObservation => ({
            ...row,
            study: { ...row.study },
            flexion: [row.flexion[0], row.flexion[1]],
            extension: [row.extension[0], row.extension[1]],
            reportedRom:
              row.reportedRom === null
                ? null
                : [row.reportedRom[0], row.reportedRom[1]],
          }),
        ),
        limits: null,
      };
}

/*
 * Primary acquisition conditions; source tables supply aggregate observations
 * only.
 */
const STUDIES: Readonly<
  Record<
    "fore" | "hind" | "goniometry",
    AutoMovieArchetypeEquineJointLimits.IStudy
  >
> = {
  fore: {
    doi: "10.3389/fvets.2021.752375",
    table: "Table 3",
    cohort:
      "11 sound elite endurance horses; 7 geldings/4 mares; age 13.8 +/- 3.2 years; mass 427 +/- 41.1 kg",
    side: "left forelimb",
    sedation: "not reported",
    acquisition:
      "2D skin-marker video; two trained handlers, three repetitions each; static overground passive mobilization",
    limitation:
      "Elbow extension may be underestimated by cooperation. Means and SDs do not establish population bounds.",
  },
  hind: {
    doi: "10.3389/fvets.2021.761500",
    table: "Table 3",
    cohort:
      "11 sound elite Arabian endurance horses; 7 geldings/4 mares; age 13.8 +/- 3.2 years; mass 427 +/- 41.1 kg",
    side: "left hindlimb",
    sedation: "not reported",
    acquisition:
      "2D skin-marker video; two trained handlers, three repetitions; safe passive mobilization without discomfort or loss of balance",
    limitation:
      "Table caption: stifle n=8, tarsus/fetlock n=9; text: nine horses underwent mobilization. Stifle extension text says 141.5; table says 141.4. ROM is retained as reported. Swimming produced more stifle flexion than passive mobilization.",
  },
  goniometry: {
    doi: "10.3415/VCOT-15-11-0182",
    table: "Table 1, goniometric measurements",
    cohort:
      "17 sound Quarter Horses, Thoroughbreds and Tennessee Walking Horses; age 4-19 years; height 139.7-157.5 cm; no radiographic osteoarthritis",
    side: "randomly selected; 12 right limbs, 5 left limbs",
    sedation: "detomidine HCl; article reports 0.2-0.4 micrograms/kg IV",
    acquisition:
      "Three blinded investigators, triplicate plastic goniometry; lifted maximal passive flexion and square full-weight standing extension",
    limitation:
      "Extension is standing posture, not forced maximal extension. Normal sedated light-breed cohort; no universal breed or subject bounds. ROM not reported in Table 1.",
  },
};

/*
 * Each angle definition follows its own study; the two methods use different
 * rays.
 */
const OBSERVATIONS: Readonly<
  Record<
    AutoMovieArchetypeEquineJointLimits.Joint,
    readonly AutoMovieArchetypeEquineJointLimits.IObservation[]
  >
> = {
  foreElbow: [
    {
      study: STUDIES.fore,
      n: 9,
      angleDefinition:
        "Dorsal angle: ulnar carpal bone, lateral humeral epicondyle, greater humeral tubercle; vertex at humeral epicondyle.",
      flexion: [58.1, 8.2],
      extension: [129.8, 9.4],
      extensionProtocol: "handler-passive",
      reportedRom: [71.7, 11.6],
    },
  ],
  foreCarpus: [
    {
      study: STUDIES.fore,
      n: 9,
      angleDefinition:
        "Palmar angle: lateral metacarpal epicondyle, ulnar carpal bone, lateral humeral epicondyle; vertex at ulnar carpal bone.",
      flexion: [30.6, 4.9],
      extension: [184.1, 3.1],
      extensionProtocol: "full-weight-standing",
      reportedRom: [153.5, 4.3],
    },
    {
      study: STUDIES.goniometry,
      n: 17,
      angleDefinition:
        "Flexion-side angle at the carpal axis; proximal ray along lateral antebrachium midpoint to radial tuberosity; distal ray along third metacarpal shaft.",
      flexion: [31, 4],
      extension: [183, 3],
      extensionProtocol: "full-weight-standing",
      reportedRom: null,
    },
  ],
  foreFetlock: [
    {
      study: STUDIES.fore,
      n: 9,
      angleDefinition:
        "Palmar angle: lateral hoof wall, lateral metacarpal epicondyle, ulnar carpal bone; vertex at metacarpal epicondyle.",
      flexion: [120.4, 7.7],
      extension: [218.2, 5.1],
      extensionProtocol: "full-weight-standing",
      reportedRom: [97.7, 5.9],
    },
    {
      study: STUDIES.goniometry,
      n: 17,
      angleDefinition:
        "Flexion-side angle at fetlock axis; rays along third metacarpal shaft and proximal phalanx toward lateral middle-phalangeal eminence.",
      flexion: [120, 4],
      extension: [210, 6],
      extensionProtocol: "full-weight-standing",
      reportedRom: null,
    },
  ],
  hindStifle: [
    {
      study: STUDIES.hind,
      n: 8,
      angleDefinition:
        "Caudal angle: lateral talar tubercle, lateral femoral epicondyle, greater femoral trochanter; vertex at femoral epicondyle.",
      flexion: [79.9, 12.7],
      extension: [141.4, 11.5],
      extensionProtocol: "handler-passive",
      reportedRom: [60.9, 13.9],
    },
  ],
  hindTarsus: [
    {
      study: STUDIES.hind,
      n: 9,
      angleDefinition:
        "Dorsal/cranial angle: lateral metatarsal epicondyle, lateral talar tubercle, lateral femoral epicondyle; vertex at talar tubercle.",
      flexion: [44.9, 4.7],
      extension: [155.1, 6.2],
      extensionProtocol: "full-weight-standing",
      reportedRom: [110.2, 6.5],
    },
    {
      study: STUDIES.goniometry,
      n: 17,
      angleDefinition:
        "Flexion-side angle at tarsal axis; proximal ray along tibial shaft toward lateral tibial condyle; distal ray along third metatarsal shaft.",
      flexion: [40, 7],
      extension: [159, 5],
      extensionProtocol: "full-weight-standing",
      reportedRom: null,
    },
  ],
  hindFetlock: [
    {
      study: STUDIES.hind,
      n: 9,
      angleDefinition:
        "Plantar angle: lateral hoof wall, lateral metatarsal epicondyle, lateral talar tubercle; vertex at metatarsal epicondyle.",
      flexion: [89.5, 7.1],
      extension: [212.7, 4.3],
      extensionProtocol: "full-weight-standing",
      reportedRom: [123.7, 5.7],
    },
    {
      study: STUDIES.goniometry,
      n: 17,
      angleDefinition:
        "Flexion-side angle at fetlock axis; rays along third metatarsal shaft and proximal phalanx toward lateral middle-phalangeal eminence.",
      flexion: [95, 5],
      extension: [206, 7],
      extensionProtocol: "full-weight-standing",
      reportedRom: null,
    },
  ],
};
