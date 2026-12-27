import { weighHumanFace } from "../weighHumanFace";

/**
 * The faces that a head is judged by: the lids and the gaze, the lips and the jaw, then the brows,
 * the cheeks and the nose. Left and right are the person's own.
 *
 * The report's `HUMAN_CAPTURE_FACES` mix the parts of a face. These move one part at a time, so
 * that a fault shows which part has it.
 */
export const HUMAN_HEAD_FACES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  "blink-half": weighHumanFace("blink", 0.5),
  "blink-full": weighHumanFace("blink"),
  wink: weighHumanFace("blinkLeft"),
  "look-down": weighHumanFace("lookDown"),
  "look-up": weighHumanFace("lookUp"),
  "look-left": weighHumanFace("lookLeft"),
  "squint-smile": { ...both("mouthSmile", 1), ...both("cheekSquint", 0.7), ...both("eyeSquint", 0.4) },
  smile: both("mouthSmile", 1),
  "jaw-half": { jawOpen: 0.5 },
  "jaw-full": { jawOpen: 1 },
  // `mouthClose` closes its share of the gap that the jaw opens, so 1 brings the lips together.
  "sealed-jaw": { jawOpen: 0.4, mouthClose: 1 },
  pucker: { mouthPucker: 1 },
  oh: { jawOpen: 0.6, mouthFunnel: 0.75 },
  ee: { ...both("mouthSmile", 0.75), ...both("mouthStretch", 0.4), jawOpen: 0.15 },
  "press-bite": { lipBiteLower: 1 },
  "smile-open": { jawOpen: 0.5, ...both("mouthSmile", 0.75) },
  "jaw-side": { jawLeft: 1, jawOpen: 0.2 },
  anger: { ...both("browDown", 1), ...both("noseSneer", 0.6), ...both("eyeSquint", 0.35) },
  surprise: { browInnerUp: 1, ...both("browOuterUp", 1), ...both("eyeWide", 0.8), jawOpen: 0.5 },
  puff: { cheekPuff: 1 },
  // The jaw of `sealed-jaw` without its lips.
  "jaw-part": { jawOpen: 0.4 },
};

function both(channel: string, weight: number): Readonly<Record<string, number>> {
  return { [`${channel}Left`]: weight, [`${channel}Right`]: weight };
}
