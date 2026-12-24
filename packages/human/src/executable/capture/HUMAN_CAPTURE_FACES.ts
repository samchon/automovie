import type { IAutoMovieBlendshapeChannel, IAutoMovieExpression } from "@automovie/interface";

const preset = (name: IAutoMovieExpression["preset"]): IAutoMovieExpression =>
  ({ preset: name, intensity: 1, blendshapes: null });

const channels = (weights: Readonly<Partial<Record<IAutoMovieBlendshapeChannel["channel"], number>>>): IAutoMovieExpression => ({
  preset: "neutral",
  intensity: 1,
  blendshapes: Object.entries(weights).map(([channel, weight]) =>
    ({ channel: channel as IAutoMovieBlendshapeChannel["channel"], weight })),
});

/** The faces of the report. The weights are chosen, and left and right are the person's own. */
export const HUMAN_CAPTURE_FACES: Readonly<Record<string, IAutoMovieExpression>> = {
  happy: preset("happy"),
  angry: preset("angry"),
  sad: preset("sad"),
  surprised: preset("surprised"),
  blink: preset("blink"),
  "left-wink-smile": channels({ eyeBlinkLeft: 1, mouthSmileLeft: 0.85, cheekSquintLeft: 0.5 }),
  "right-wink-brow": channels({ eyeBlinkRight: 1, browOuterUpLeft: 0.9 }),
  squint: channels({ eyeSquintLeft: 1, eyeSquintRight: 1, browDownLeft: 0.7, browDownRight: 0.7 }),
  "half-squint": channels({ eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browDownLeft: 0.35, browDownRight: 0.35 }),
  "inner-brow-frown": channels({ browInnerUp: 1, mouthFrownLeft: 0.75, mouthFrownRight: 0.75 }),
  "uneven-brows": channels({ browOuterUpRight: 1, browDownLeft: 0.8, eyeWideRight: 0.5 }),
  "puffed-cheeks": channels({ cheekPuff: 1, mouthPressLeft: 0.6, mouthPressRight: 0.6 }),
  "rounded-lips": channels({ mouthFunnel: 1, jawOpen: 0.25 }),
  "mouth-left": channels({ mouthLeft: 1, mouthDimpleLeft: 0.6 }),
  "nose-wrinkle": channels({ noseSneerLeft: 1, noseSneerRight: 1, cheekSquintRight: 0.6 }),
  "open-jaw": channels({ jawOpen: 0.65, mouthUpperUpLeft: 0.4, mouthUpperUpRight: 0.4 }),
  "open-grin": channels({
    mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.32, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
  }),
};
