import type { HumanParameterForm } from "./HumanParameterForm";

const NUMBER: HumanParameterForm = { optional: "number" };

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
  readonly placed: HumanParameterForm;
  readonly own: HumanParameterForm;
} = {
  placed: PLACED,
  own: {
    list: {
      fields: {
        amount: "number", seed: NUMBER, sizeMm: NUMBER, contrast: NUMBER,
        sites: {
          optional: {
            fields: {
              forehead: NUMBER, nose: NUMBER, cheeks: NUMBER, perioral: NUMBER, scalp: NUMBER, neck: NUMBER, chest: NUMBER,
              back: NUMBER, abdomen: NUMBER, arms: NUMBER, hands: NUMBER, legs: NUMBER, feet: NUMBER,
            },
          },
        },
        placed: { optional: PLACED },
        perSquareCm: NUMBER, melanin: NUMBER, blood: NUMBER, edge: NUMBER, uneven: NUMBER, heightMm: NUMBER,
      },
    },
  },
};
