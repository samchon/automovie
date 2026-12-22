import type { MotionInventory } from "../MotionInventory";

/** Company, shared work, grooming, beds and medical care. */
export const socialTopicInventory = {
  names: {
    AutoMovieMotionHumanSocial: {
      whisperListen: "whisperListen",
      lipKiss: "lipKiss",
      receiveKiss: "receiveKiss",
      backRub: "backRub",
      handSqueeze: "handSqueeze",
      offerArm: "offerArm",
      burpInfant: "burpInfant",
      rockToSleep: "rockToSleep",
      crowdNavigate: "crowdNavigate",
      turnToSpeaker: "turnToSpeaker",
      doubleTake: "doubleTake",
      peek: "peek",
      eavesdrop: "eavesdrop",
    },
    AutoMovieMotionHumanGroomingTasks: {
      brushTeeth: "brushTeeth",
      washFaceAndHands: "washFaceAndHands",
      towelDry: "towelDry",
      combOrBrushHair: "combOrBrushHair",
      shaveFace: "shaveFace",
      applyMakeup: "applyMakeup",
      checkCompactMirror: "checkCompactMirror",
      showerWash: "showerWash",
    },
    AutoMovieMotionHumanMedical: {
      checkVitals: "checkVitals",
      auscultateStethoscope: "auscultateStethoscope",
      administerInjection: "administerInjection",
      faintAndCollapse: "faintAndCollapse",
      chairSlump: "chairSlump",
      regainConsciousness: "regainConsciousness",
    },
    AutoMovieMotionHumanClothInteraction: {
      pullBlanketOver: "pullBlanketOver",
    },
    AutoMovieMotionHumanAdHocSurface: {
      braceAndPassTightSpace: "braceAndPassTightSpace",
      perchAndPropOnSurface: "perchAndPropOnSurface",
      footPropAndStepRest: "footPropAndStepRest",
    },
    AutoMovieMotionHumanTasks: {
      cprCompressionsAndRescue: "cprCompressionsAndRescue",
      twoPersonFurnitureMove: "twoPersonFurnitureMove",
    },
  },
  presets: [],
} as const satisfies MotionInventory.ITopic;
