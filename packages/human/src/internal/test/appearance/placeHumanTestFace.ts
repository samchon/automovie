import type { IHumanFaceLandmarks } from "../../skin-relief/IHumanFaceLandmarks";

/** An unwrapped face whose places keep one arrangement about the eyes, millimetres. */
export function placeHumanTestFace(breadth: number, height: number, eyes: number): IHumanFaceLandmarks {
  const up = (over: number): number => eyes + height * over;
  return {
    axis: 0, radius: 0.09 * breadth, eye: [35 * breadth, up(0)], eyeOuter: [50 * breadth, up(0)],
    eyeRadius: [16 * breadth, 7 * height], browPeak: [33 * breadth, up(16)], noseRoot: [0, up(2)],
    noseWing: [17 * breadth, up(-44)], mouthCorner: [25 * breadth, up(-80)], chin: [0, up(-109)],
    foreheadTop: up(63), noseBase: up(-51), upperLipBorder: up(-69), lowerLipBorder: up(-92),
    mouthLine: up(-81), menton: up(-122),
  };
}
