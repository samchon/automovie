import type { AutoMovieArchetypeEquineJointLimits } from "../../animals/equine/AutoMovieArchetypeEquineJointLimits";
import { EQUINE_JOINT_LIMIT_STUDIES } from "./EQUINE_JOINT_LIMIT_STUDIES";

/**
 * Each angle definition follows its own study; the two methods use different
 * rays.
 */
export const EQUINE_JOINT_LIMIT_OBSERVATIONS: Readonly<
  Record<
    AutoMovieArchetypeEquineJointLimits.Joint,
    readonly AutoMovieArchetypeEquineJointLimits.IObservation[]
  >
> = {
  foreElbow: [
    {
      study: EQUINE_JOINT_LIMIT_STUDIES.fore,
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
      study: EQUINE_JOINT_LIMIT_STUDIES.fore,
      n: 9,
      angleDefinition:
        "Palmar angle: lateral metacarpal epicondyle, ulnar carpal bone, lateral humeral epicondyle; vertex at ulnar carpal bone.",
      flexion: [30.6, 4.9],
      extension: [184.1, 3.1],
      extensionProtocol: "full-weight-standing",
      reportedRom: [153.5, 4.3],
    },
    {
      study: EQUINE_JOINT_LIMIT_STUDIES.goniometry,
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
      study: EQUINE_JOINT_LIMIT_STUDIES.fore,
      n: 9,
      angleDefinition:
        "Palmar angle: lateral hoof wall, lateral metacarpal epicondyle, ulnar carpal bone; vertex at metacarpal epicondyle.",
      flexion: [120.4, 7.7],
      extension: [218.2, 5.1],
      extensionProtocol: "full-weight-standing",
      reportedRom: [97.7, 5.9],
    },
    {
      study: EQUINE_JOINT_LIMIT_STUDIES.goniometry,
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
      study: EQUINE_JOINT_LIMIT_STUDIES.hind,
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
      study: EQUINE_JOINT_LIMIT_STUDIES.hind,
      n: 9,
      angleDefinition:
        "Dorsal/cranial angle: lateral metatarsal epicondyle, lateral talar tubercle, lateral femoral epicondyle; vertex at talar tubercle.",
      flexion: [44.9, 4.7],
      extension: [155.1, 6.2],
      extensionProtocol: "full-weight-standing",
      reportedRom: [110.2, 6.5],
    },
    {
      study: EQUINE_JOINT_LIMIT_STUDIES.goniometry,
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
      study: EQUINE_JOINT_LIMIT_STUDIES.hind,
      n: 9,
      angleDefinition:
        "Plantar angle: lateral hoof wall, lateral metatarsal epicondyle, lateral talar tubercle; vertex at metatarsal epicondyle.",
      flexion: [89.5, 7.1],
      extension: [212.7, 4.3],
      extensionProtocol: "full-weight-standing",
      reportedRom: [123.7, 5.7],
    },
    {
      study: EQUINE_JOINT_LIMIT_STUDIES.goniometry,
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
