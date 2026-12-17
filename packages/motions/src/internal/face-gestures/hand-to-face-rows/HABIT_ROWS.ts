import type { IAutoMovieMotionHumanHandToFaceRows } from "@automovie/interface";

/** Private rows selected by the daily habit templates. */
export const HABIT_ROWS: Readonly<
  Record<
    | "checkWatch"
    | "rubEyes"
    | "fanSelf"
    | "photograph"
    | "selfie"
    | "smoke"
    | "lightCigarette"
    | "applyLipstick"
    | "applyCream"
    | "blowNose",
    IAutoMovieMotionHumanHandToFaceRows.IRow
  >
> = {
  checkWatch: {
    region: null,
    // The watch face lies on the back of the wrist.
    effector: {
      surface: "wrist",
      shape: "relaxed",
      facing: "-palm",
      along: "fingers",
    },
    kind: "hold",
    count: 1,
    hold: 1.5,
    tangent: "across",
    head: 20,
    at: "atWatch",
  },
  rubEyes: {
    region: "noseBridge",
    effector: { surface: "indexTip", shape: "point" },
    kind: "rub",
    count: 2,
    hold: 0.2,
    tangent: "across",
    head: 10,
    at: "atEyes",
  },
  fanSelf: {
    region: "cheekRight",
    effector: { surface: "grip", shape: "relaxed" },
    kind: "rub",
    count: 6,
    hold: 0,
    tangent: "up",
    head: 0,
    at: "atFan",
  },
  photograph: {
    region: "noseBridge",
    effector: { surface: "grip", shape: "fist" },
    kind: "hold",
    count: 1,
    hold: 0,
    tangent: "across",
    point: "screen",
    head: 0,
    at: "atViewfinder",
  },
  selfie: {
    region: null,
    view: "level",
    effector: { surface: "grip", shape: "fist", facing: "-palm", along: "thumb" },
    kind: "hold",
    count: 1,
    hold: 0,
    tangent: "up",
    point: "screen",
    head: 0,
    at: "atCamera",
  },
  smoke: {
    region: "mouth",
    effector: {
      surface: "indexTip",
      shape: "point",
      tool: { fingers: 0.15 },
      facing: "palm",
      along: "fingers",
    },
    kind: "hold",
    count: 1,
    hold: 1.6,
    tangent: "up",
    point: "mouth",
    head: 0,
    at: "atMouth",
  },
  lightCigarette: {
    region: "mouth",
    level: true,
    // The stock implied cigarette uses the lower length of the archetype's
    // sourced 70 to 100 mm band (SMOKING_PROP_DRAW_BANDS).
    outward: 0.07,
    effector: { surface: "grip", shape: "fist", facing: "fingers", along: "thumb" },
    kind: "hold",
    count: 1,
    hold: 0,
    tangent: "up",
    point: "flame",
    head: 0,
    at: "atFlame",
  },
  applyLipstick: {
    region: "mouth",
    effector: { surface: "indexTip", shape: "point" },
    kind: "rub",
    count: 1,
    hold: 0,
    tangent: "across",
    point: "face",
    head: 0,
    at: "atMouth",
  },
  applyCream: {
    region: "cheekRight",
    other: "cheekLeft",
    effector: { surface: "palm", shape: "flat" },
    kind: "rub",
    count: 2,
    hold: 0,
    tangent: "up",
    head: 0,
    at: "atFace",
  },
  blowNose: {
    region: "nose",
    effector: { surface: "palm", shape: "flat" },
    kind: "hold",
    count: 1,
    hold: 0,
    tangent: "up",
    point: "face",
    head: 0,
    at: "atNose",
  },
};
