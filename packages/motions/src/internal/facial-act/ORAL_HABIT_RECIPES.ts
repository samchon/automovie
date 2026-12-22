import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/** One keyed stage of a habit: a whole face of its moment and its weight. */
type IStage = {
  readonly recipe: IAutoMovieExpressionRecipe;
  readonly weight: number;
};

const LIP_BITE_DROP: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipBiteDrop",
  bases: [],
  channels: { jawOpen: 0.2 },
};

const LIP_BITE_TUCK: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipBite",
  bases: [],
  channels: {
    jawOpen: 0.05,
    lipBiteLower: 0.8,
    mouthPressLeft: 0.3,
    mouthPressRight: 0.3,
  },
};

const LIP_BITE_RELEASE: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipBiteRelease",
  bases: [],
  channels: { jawOpen: 0.08 },
};

const LIP_PURSE: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipPurse",
  bases: [],
  channels: {
    mouthPucker: 0.7,
    mouthPressLeft: 0.4,
    mouthPressRight: 0.4,
    mouthShrugLower: 0.25,
    chinDimple: 0.2,
  },
};

const LIP_LICK_OPEN: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipLickOpen",
  bases: [],
  channels: { jawOpen: 0.12, tongueOut: 0.4 },
};

const LIP_LICK_LEFT: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipLickLeft",
  bases: [],
  channels: {
    jawOpen: 0.12,
    tongueOut: 0.4,
    tongueTipLeft: 0.6,
    tongueLickSweep: 0.4,
  },
};

const LIP_LICK_RIGHT: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipLickRight",
  bases: [],
  channels: {
    jawOpen: 0.12,
    tongueOut: 0.4,
    tongueTipRight: 0.6,
    tongueLickSweep: 0.4,
  },
};

const LIP_LICK_RESUME: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipLickResume",
  bases: [],
  channels: { jawOpen: 0.06, tongueOut: 0.2 },
};

const LIP_LICK_PRESS: IAutoMovieExpressionRecipe = {
  name: "oralHabitLipLickPress",
  bases: [],
  channels: { mouthPressLeft: 0.4, mouthPressRight: 0.4 },
};

const JAW_CLENCH: IAutoMovieExpressionRecipe = {
  name: "oralHabitJawClench",
  bases: [],
  channels: {
    mouthPressLeft: 0.65,
    mouthPressRight: 0.65,
    neckTensionLeft: 0.4,
    neckTensionRight: 0.4,
  },
};

const GULP_PRESS: IAutoMovieExpressionRecipe = {
  name: "oralHabitGulpPress",
  bases: [],
  channels: { mouthPressLeft: 0.5, mouthPressRight: 0.5 },
};

const GULP_THROAT: IAutoMovieExpressionRecipe = {
  name: "oralHabitGulpThroat",
  bases: [],
  channels: {
    mouthPressLeft: 0.3,
    mouthPressRight: 0.3,
    neckTensionLeft: 0.55,
    neckTensionRight: 0.55,
  },
};

const CHEEK_PUFF: IAutoMovieExpressionRecipe = {
  name: "oralHabitCheekPuff",
  bases: [],
  channels: {
    cheekPuff: 0.85,
    mouthClose: 0.3,
    mouthPressLeft: 0.4,
    mouthPressRight: 0.4,
  },
};

const CHEEK_PUFF_RELEASE: IAutoMovieExpressionRecipe = {
  name: "oralHabitCheekPuffRelease",
  bases: [],
  channels: {
    cheekPuff: 0.15,
    jawOpen: 0.15,
    mouthPressLeft: 0.15,
    mouthPressRight: 0.15,
  },
};

/**
 * Recipe sequences of the six oral habits.
 *
 * Every channel weight, stage weight and asymmetry is an authored choice. Each
 * habit's stages stand in order and include a leading and a trailing key of
 * weight 0, so the caller supplies one instant per stage.
 */
export const ORAL_HABIT_RECIPES: Readonly<
  Record<
    "lipBite" | "lipPurse" | "lipLick" | "jawClench" | "gulp" | "cheekPuff",
    readonly IStage[]
  >
> = {
  lipBite: [
    { recipe: LIP_BITE_DROP, weight: 0 },
    { recipe: LIP_BITE_DROP, weight: 1 },
    { recipe: LIP_BITE_TUCK, weight: 1 },
    { recipe: LIP_BITE_TUCK, weight: 1 },
    { recipe: LIP_BITE_RELEASE, weight: 1 },
    { recipe: LIP_BITE_RELEASE, weight: 0 },
  ],
  lipPurse: [
    { recipe: LIP_PURSE, weight: 0 },
    { recipe: LIP_PURSE, weight: 1 },
    { recipe: LIP_PURSE, weight: 1 },
    { recipe: LIP_PURSE, weight: 0 },
  ],
  lipLick: [
    { recipe: LIP_LICK_OPEN, weight: 0 },
    { recipe: LIP_LICK_OPEN, weight: 1 },
    { recipe: LIP_LICK_LEFT, weight: 1 },
    { recipe: LIP_LICK_RIGHT, weight: 1 },
    { recipe: LIP_LICK_RESUME, weight: 0.5 },
    { recipe: LIP_LICK_PRESS, weight: 1 },
    { recipe: LIP_LICK_PRESS, weight: 0 },
  ],
  jawClench: [
    { recipe: JAW_CLENCH, weight: 0 },
    { recipe: JAW_CLENCH, weight: 1 },
    { recipe: JAW_CLENCH, weight: 0.55 },
    { recipe: JAW_CLENCH, weight: 1 },
    { recipe: JAW_CLENCH, weight: 0 },
  ],
  gulp: [
    { recipe: GULP_PRESS, weight: 0 },
    { recipe: GULP_PRESS, weight: 1 },
    { recipe: GULP_THROAT, weight: 1 },
    { recipe: GULP_THROAT, weight: 0.5 },
    { recipe: GULP_THROAT, weight: 0 },
  ],
  cheekPuff: [
    { recipe: CHEEK_PUFF, weight: 0 },
    { recipe: CHEEK_PUFF, weight: 1 },
    { recipe: CHEEK_PUFF, weight: 1 },
    { recipe: CHEEK_PUFF_RELEASE, weight: 1 },
    { recipe: CHEEK_PUFF_RELEASE, weight: 0 },
  ],
};
