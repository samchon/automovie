import type { HumanParameterForm } from "./HumanParameterForm";

const NUMBER: HumanParameterForm = { optional: "number" };

const COLOR: HumanParameterForm = {
  optional: {
    fields: {
      r: "number",
      g: "number",
      b: "number",
      a: { nullable: "number" },
      hex: { nullable: "string" },
    },
  },
};

const PLACE: HumanParameterForm = {
  fields: {
    joint: "string",
    until: { optional: "string" },
    along: NUMBER,
    toward: { fields: { x: "number", y: "number", z: "number" } },
  },
};

const PLACED: HumanParameterForm = {
  list: { fields: { at: PLACE, to: { optional: PLACE }, sizeMm: NUMBER } },
};

/** Forms of the marks that stand at a place and of the kinds that no word names. */
export const HUMAN_SKIN_MARK_FORMS: {
  readonly color: HumanParameterForm;
  readonly patterns: HumanParameterForm;
  readonly placed: HumanParameterForm;
  readonly own: HumanParameterForm;
} = {
  color: COLOR,
  patterns: {
    list: {
      fields: {
        at: { fields: { owner: "string", station: "number", phase: "number" } },
        across: { optional: { list: "string" } },
        widthMm: "number",
        heightMm: "number",
        angle: NUMBER,
        color: COLOR,
        reliefMm: NUMBER,
        repeat: { optional: { fields: { seed: "number", density: "number" } } },
      },
    },
  },
  placed: PLACED,
  own: {
    list: {
      fields: {
        amount: "number",
        seed: NUMBER,
        sizeMm: NUMBER,
        contrast: NUMBER,
        sites: {
          optional: {
            fields: {
              forehead: NUMBER,
              nose: NUMBER,
              cheeks: NUMBER,
              perioral: NUMBER,
              scalp: NUMBER,
              neck: NUMBER,
              chest: NUMBER,
              back: NUMBER,
              abdomen: NUMBER,
              arms: NUMBER,
              hands: NUMBER,
              legs: NUMBER,
              feet: NUMBER,
            },
          },
        },
        placed: { optional: PLACED },
        perSquareCm: NUMBER,
        melanin: NUMBER,
        blood: NUMBER,
        edge: NUMBER,
        uneven: NUMBER,
        heightMm: NUMBER,
      },
    },
  },
};
