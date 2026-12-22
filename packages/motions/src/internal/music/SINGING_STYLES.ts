import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/** How one way of singing holds a passage. */
export interface ISungPassage {
  /** Metres from the lips to the microphone. */
  readonly distance: number;

  /** Degrees the head goes back; ahead below 0. */
  readonly headBack: number;

  /** Degrees the trunk leans in. */
  readonly lean: number;

  /** Where the free palm goes from its shoulder, in forearm lengths outward, up and ahead. */
  readonly palm: readonly [out: number, up: number, ahead: number];

  /** The face at its fullest. */
  readonly face: IAutoMovieExpressionRecipe;
}

const SOFT_FACE: IAutoMovieExpressionRecipe = {
  name: "singingSoft", bases: [],
  channels: { jawOpen: 0.2, browInnerUpLeft: 0.25, browInnerUpRight: 0.25, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
};

const BELT_FACE: IAutoMovieExpressionRecipe = {
  name: "singingBelt", bases: [],
  channels: {
    jawOpen: 0.7, mouthStretchLeft: 0.25, mouthStretchRight: 0.25, browInnerUpLeft: 0.6, browInnerUpRight: 0.6,
    eyeBlinkLeft: 0.7, eyeBlinkRight: 0.7, eyeSquintLeft: 0.4, eyeSquintRight: 0.4,
  },
};

/** The ordinary and the loudest passages of four styles. The numbers are authored choices. */
export const SINGING_STYLES = {
  ballad: {
    plain: { distance: 0.04, headBack: -4, lean: 3, palm: [0.3, -0.6, 0.7], face: SOFT_FACE },
    belt: { distance: 0.09, headBack: 12, lean: 0, palm: [0.7, 0.2, 0.9], face: BELT_FACE },
  },
  pop: {
    plain: { distance: 0.04, headBack: 0, lean: 2, palm: [0.6, -0.3, 0.8], face: SOFT_FACE },
    belt: { distance: 0.1, headBack: 10, lean: 0, palm: [0.6, 0.9, 0.6], face: BELT_FACE },
  },
  rock: {
    plain: { distance: 0.03, headBack: -6, lean: 8, palm: [0.6, -0.5, 0.6], face: SOFT_FACE },
    belt: { distance: 0.06, headBack: 22, lean: 0, palm: [0.8, 1.2, 0.3], face: BELT_FACE },
  },
  crooner: {
    plain: { distance: 0.05, headBack: 3, lean: 1, palm: [0.4, -0.7, 0.6], face: SOFT_FACE },
    belt: { distance: 0.08, headBack: 7, lean: 0, palm: [0.7, -0.1, 0.8], face: BELT_FACE },
  },
} as const satisfies Readonly<Record<string, Readonly<Record<"plain" | "belt", ISungPassage>>>>;
