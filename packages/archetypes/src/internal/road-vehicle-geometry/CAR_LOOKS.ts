/**
 * The colours of a car's parts and their authored densities against the body's,
 * which is 1: a thin pane fills half its slab and a padded seat a fifth.
 */
export const CAR_LOOKS = {
  /** The shell and the class's rear. */
  body: { color: "#3f6c8f" },

  /** The doors. */
  door: { color: "#355c7a" },

  /** The side windows. */
  glass: { color: "#a9c4d6", density: 0.5 },

  /** The seats. */
  cloth: { color: "#6f7f93", density: 0.2 },

  /** Door handles, hubs and the steering wheel's spoke. */
  metal: { color: "#c9ccd1" },

  /** The steering wheel's rim and the pedal. */
  dark: { color: "#22262b" },

  /** The steering column. */
  grey: { color: "#55595f" },

  /** The tyres. */
  tyre: { color: "#22262b", surface: "rubber" },
} as const;
