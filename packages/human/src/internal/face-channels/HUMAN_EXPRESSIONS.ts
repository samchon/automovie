/**
 * The channels that each named expression of a person moves, with the share of its strength
 * that each takes.
 *
 * Which channels make an expression and every share below 1 are estimates. The names are
 * those of an exchanged avatar, whose maker decides what they show.
 *
 * @reference [VRM](https://github.com/vrm-c/vrm-specification): the names of the expressions
 */
export const HUMAN_EXPRESSIONS: Readonly<Partial<Record<string, readonly (readonly [string, number])[]>>> = {
  happy: [
    ["mouthSmileLeft", 1],
    ["mouthSmileRight", 1],
    ["cheekSquintLeft", 0.35],
    ["cheekSquintRight", 0.35],
  ],
  angry: [
    ["browDownLeft", 1],
    ["browDownRight", 1],
    ["eyeSquintLeft", 0.35],
    ["eyeSquintRight", 0.35],
  ],
  sad: [
    ["mouthFrownLeft", 0.75],
    ["mouthFrownRight", 0.75],
    ["browInnerUp", 0.45],
  ],
  relaxed: [
    ["eyeSquintLeft", 0.25],
    ["eyeSquintRight", 0.25],
    ["mouthSmileLeft", 0.2],
    ["mouthSmileRight", 0.2],
  ],
  surprised: [
    ["browInnerUp", 1],
    ["eyeWideLeft", 0.8],
    ["eyeWideRight", 0.8],
    ["jawOpen", 0.75],
  ],
  aa: [["jawOpen", 1]],
  ih: [
    ["jawOpen", 0.35],
    ["mouthSmileLeft", 0.45],
    ["mouthSmileRight", 0.45],
  ],
  ou: [
    ["mouthFunnel", 0.8],
    ["mouthPucker", 0.55],
  ],
  ee: [
    ["mouthSmileLeft", 0.75],
    ["mouthSmileRight", 0.75],
  ],
  oh: [
    ["jawOpen", 0.6],
    ["mouthFunnel", 0.75],
  ],
  blink: [
    ["eyeBlinkLeft", 1],
    ["eyeBlinkRight", 1],
  ],
  blinkLeft: [["eyeBlinkLeft", 1]],
  blinkRight: [["eyeBlinkRight", 1]],
  lookUp: [
    ["eyeLookUpLeft", 1],
    ["eyeLookUpRight", 1],
  ],
  lookDown: [
    ["eyeLookDownLeft", 1],
    ["eyeLookDownRight", 1],
  ],
  lookLeft: [
    ["eyeLookOutLeft", 1],
    ["eyeLookInRight", 1],
  ],
  lookRight: [
    ["eyeLookInLeft", 1],
    ["eyeLookOutRight", 1],
  ],
};
