/** The places most declarations are made of. */
export const MODEL_PLACE = {
  metres: { number: "m" },
  degrees: { number: "degrees" },
  ratio: { number: "" },
  kilograms: { number: "kg" },
  density: { number: "kg/m3" },
  pascals: { number: "kg/m/s2" },
  seconds: { number: "s" },
  hertz: { number: "1/s" },
  /** A number whose unit the kind of a joint or another field decides. */
  own: { number: null },
  word: { text: "word" },
  words: { list: { text: "word" } },
  part: { text: "part" },
  parts: { list: { text: "part" } },
  contact: { text: "contact" },
  contacts: { list: { text: "contact" } },
  /** A flag, or one of the fixed words its type lists. */
  fixed: {},
} as const;
