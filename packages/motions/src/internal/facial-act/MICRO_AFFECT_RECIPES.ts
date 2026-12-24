import { EMOTION_FACES } from "../facial-expression/EMOTION_FACES";
import type { IFacialSided } from "../facial-expression/IFacialSided";

/** How much stronger a leak shows on the side that leads, an authored choice. */
const LEAD = 1.15;

/** The paired muscles of a leak on its leading side, with the other side weaker by {@link LEAD}. */
function leaked(
  leading: IFacialSided["leading"],
  share: number,
  central: IFacialSided["central"] = {},
): IFacialSided {
  const taken = (part: number): IFacialSided["leading"] =>
    Object.fromEntries(
      Object.entries(leading).map(([muscle, weight]) => [muscle, weight * part]),
    );
  return { leading: taken(share), following: taken(share / LEAD), central };
}

const { stern, disgusted, smile, dejected, startled } = EMOTION_FACES;

/** The share of the startled face that a surprise leaks. */
const SURPRISE = 0.65;

/**
 * Minimal diagnostic muscle subsets of concealed affects for a micro-expression.
 *
 * Every share is an authored choice: the upper face, a lip corner or the upper lid
 * carries only the trace of the affect. An affect that has a face of its own in
 * `EMOTION_FACES` leaks a share of that face's muscles. A leak is seldom even, so
 * the leading side is stronger. Contempt shows on the leading side alone.
 */
export const MICRO_AFFECT_RECIPES: Readonly<
  Record<
    "anger" | "contempt" | "disgust" | "fear" | "joy" | "sadness" | "surprise" | "doubt",
    IFacialSided
  >
> = {
  anger: leaked(
    { browDown: stern.lead.browDownLeft, mouthPress: stern.lead.mouthPressLeft },
    1,
  ),
  contempt: {
    leading: { mouthDimple: 0.45, mouthUpperUp: 0.3 },
    following: {},
    central: {},
  },
  disgust: leaked(
    {
      noseSneer: disgusted.lead.noseSneerLeft,
      mouthUpperUp: disgusted.lead.mouthUpperUpLeft,
    },
    0.68,
  ),
  fear: leaked({ browDown: 0.35, eyeWide: 0.52, mouthStretch: 0.52 }, 1, {
    browInnerUp: 0.45,
  }),
  joy: leaked(
    {
      mouthSmile: smile.lead.mouthSmileLeft,
      cheekSquint: smile.follow.cheekSquintLeft,
    },
    0.6,
  ),
  sadness: leaked(
    {
      browInnerUp: dejected.lead.browInnerUpLeft,
      mouthFrown: dejected.lead.mouthFrownLeft,
    },
    0.9,
  ),
  surprise: leaked(
    {
      browOuterUp: startled.lead.browOuterUpLeft,
      eyeWide: startled.lead.eyeWideLeft,
    },
    SURPRISE,
    { browInnerUp: startled.lead.browInnerUp * SURPRISE },
  ),
  doubt: {
    leading: { browInnerUp: 0.35 },
    following: { mouthPress: 0.3 },
    central: {},
  },
};
