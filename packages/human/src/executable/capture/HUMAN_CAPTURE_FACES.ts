import { weighHumanFace } from "./weighHumanFace";

/** The faces of the report. The weights of their channels are chosen, and left and right are the person's own. */
export const HUMAN_CAPTURE_FACES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  happy: weighHumanFace("happy"),
  angry: weighHumanFace("angry"),
  sad: weighHumanFace("sad"),
  surprised: weighHumanFace("surprised"),
  blink: weighHumanFace("blink"),
  "left-wink-smile": { eyeBlinkLeft: 1, mouthSmileLeft: 0.85, cheekSquintLeft: 0.5 },
  "right-wink-brow": { eyeBlinkRight: 1, browOuterUpLeft: 0.9 },
  squint: { eyeSquintLeft: 1, eyeSquintRight: 1, browDownLeft: 0.7, browDownRight: 0.7 },
  "half-squint": { eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browDownLeft: 0.35, browDownRight: 0.35 },
  "inner-brow-frown": { browInnerUp: 1, mouthFrownLeft: 0.75, mouthFrownRight: 0.75 },
  "uneven-brows": { browOuterUpRight: 1, browDownLeft: 0.8, eyeWideRight: 0.5 },
  "puffed-cheeks": { cheekPuff: 1, mouthPressLeft: 0.6, mouthPressRight: 0.6 },
  "rounded-lips": { mouthFunnel: 1, jawOpen: 0.25 },
  "mouth-left": { mouthLeft: 1, mouthDimpleLeft: 0.6 },
  "nose-wrinkle": { noseSneerLeft: 1, noseSneerRight: 1, cheekSquintRight: 0.6 },
  "open-jaw": { jawOpen: 0.65, mouthUpperUpLeft: 0.4, mouthUpperUpRight: 0.4 },
  "open-grin": {
    mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.32, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
  },
};
