import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";

function halfOf(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  name: string,
  fallback: number,
): number {
  const s: IHumanSkinSketch | undefined = sketches[name];
  if (s !== undefined && s.half !== undefined && s.half > 0) {
    return s.half;
  }
  return fallback;
}

function minHalfOf(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  names: readonly string[],
  fallback: number,
): number {
  let best: number = Infinity;
  for (let i: number = 0; i < names.length; ++i) {
    const h: number = halfOf(sketches, names[i]!, Infinity);
    if (h < best) best = h;
  }
  return best < Infinity ? best : fallback;
}

const [THUMB_NAME, ...fingerNames]: readonly string[] = Object.keys(HUMAN_FINGER_FORMS);

const toeNames: readonly string[] = Object.keys(HUMAN_TOE_FORMS);

/**
 * Resolve every physical join width (mm) declared in `HUMAN_SKIN_ASSEMBLY` directly from the
 * sketched part half-breadths (`sketch.half`), scaling cleanly across adults and children.
 */
export function measureSkinRounds(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
): IHumanJoinWidths {
  const headHalf: number = halfOf(sketches, "head", 75);
  const armHalf: number = halfOf(sketches, "arm", 45);
  const legHalf: number = halfOf(sketches, "leg", 80);
  const footHalf: number = halfOf(sketches, "foot", 42);
  const earHalf: number = halfOf(sketches, "ear", 13.7);
  const noseHalf: number = halfOf(sketches, "nose", 16.3);
  const nostrilHalf: number = halfOf(sketches, "nostril", 5);
  const lipsHalf: number = halfOf(sketches, "lips", 25);
  const lidsHalf: number = halfOf(sketches, "lids", 15.85);
  const thumbHalf: number = halfOf(sketches, THUMB_NAME!, 9);
  const minFingerHalf: number = minHalfOf(sketches, fingerNames, 7);
  const minToeHalf: number = minHalfOf(sketches, toeNames, 6);

  return {
    neck: 0.3569 * headHalf,
    shoulder: 0.2298 * armHalf,
    hip: 0.1836 * legHalf,
    groin: 0.0514 * legHalf,
    ankle: 1.2117 * footHalf,
    ear: 0.5091 * earHalf,
    earCut: (0.4 / 13.7) * earHalf,
    nose: (1.4 / 16.3) * noseHalf,
    columella: 0.2 * noseHalf,
    noseWing: 0.3 * noseHalf,
    nostrilCut: 0.11 * nostrilHalf,
    lips: (1 / 25) * lipsHalf,
    lids: (1 / 15.85) * lidsHalf,
    thumb: 0.9804 * thumbHalf,
    fingers: 1.269 * minFingerHalf,
    toes: 1.1377 * minToeHalf,
    nailOf: (nailName: string): number => 0.5 * halfOf(sketches, nailName, 4.5),
  };
}
