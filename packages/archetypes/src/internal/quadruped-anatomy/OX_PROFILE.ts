import { OX_COLORS } from "./OX_COLORS";
import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";

/** The digit that no study measured, authored, metres. */
export const OX_DIGIT: number = 0.1 * OX_BODY_MEASURES.withers;

/**
 * A coarse Kathani working bullock.
 *
 * The survey's withers, girth, body, face, ear, horn and tail means of 2614
 * bullocks stay together in `OX_BODY_MEASURES`. It supplies no limb lengths, neck
 * dimensions, joint directions or live mass. The limbs and the neck are those of
 * `OX_LIMB_SEGMENTS`, which an author replaces. The neck's radius, 0.65 of the
 * width of the forehead, the digit, the directions, the bars' radii and the
 * colours are authored, and none is an anatomical limit.
 */
export const OX_PROFILE: IQuadrupedBodyProfileProps = {
  measures: {
    withers: OX_BODY_MEASURES.withers,
    body: OX_BODY_MEASURES.body,
    neck: OX_LIMB_SEGMENTS.neck,
    neckRadius: 0.65 * OX_BODY_MEASURES.headWidth,
    head: OX_BODY_MEASURES.head,
    headRadius: 0.5 * OX_BODY_MEASURES.headWidth,
    tail: OX_BODY_MEASURES.tail,
  },
  fore: [...OX_LIMB_SEGMENTS.fore, OX_DIGIT],
  hind: [...OX_LIMB_SEGMENTS.hind, OX_DIGIT],
  construction: {
    withersRadius: 0.05,
    pelvisRun: 0.15,
    neckRootDrop: 0.09,
    neckPitch: 10,
    headPitch: 50,
    tailPitch: 85,
    tailRadius: 0.012,
    tailDock: 0.5,
    inset: 0.2,
    forePitch: [-30, 10, 0, 0],
    hindPitch: [40, -40, 0, 0],
    barRadii: [0.055, 0.033, 0.025, 0.03],
  },
  colors: OX_COLORS,
};
