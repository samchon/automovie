import type { IAutoMovieHumanError } from "@automovie/interface";

import type { HumanParameterForm } from "../parameter-resolution/HumanParameterForm";
import { copyHumanParameterForm } from "../parameter-resolution/copyHumanParameterForm";

/**
 * Copy an authored style and freeze it, or say where its form is wrong.
 *
 * Only the form of the fields is read here. A style of the right form is always
 * grown, and `settleHumanHairDesign` names what it changes in it.
 *
 * @param input Authored style.
 * @param path Path of the style in the author's record.
 * @param errors Takes one error a fault.
 */
export function readHumanHairDesign(
  input: object,
  path: string,
  errors: IAutoMovieHumanError[],
): unknown {
  return copyHumanParameterForm(input, DESIGN, path, errors);
}

const POINT: HumanParameterForm = {
  fields: { bearing: "number", elevation: "number" },
};

const ROPE: HumanParameterForm = {
  nullable: {
    fields: { strands: "number", thickness: "number", pitch: "number" },
  },
};

const DESIGN: HumanParameterForm = {
  fields: {
    parts: { list: { fields: { name: "string", points: { list: POINT } } } },
    locks: {
      list: {
        fields: {
          name: "string",
          side: ["both", "one"],
          root: POINT,
          path: {
            list: {
              fields: { bearing: "number", elevation: "number", off: "number" },
            },
          },
          length: "number",
          rise: "number",
          hold: "number",
          turn: "number",
          width: "number",
          gather: "number",
          stagger: "number",
          weight: "number",
          tie: { nullable: "string" },
          rope: ROPE,
          row: "boolean",
        },
      },
    },
    ties: {
      list: {
        fields: {
          name: "string",
          place: POINT,
          off: "number",
          radius: "number",
          tail: "number",
          rope: ROPE,
          bun: { nullable: "number" },
        },
      },
    },
    hem: { nullable: { fields: { front: "number", back: "number" } } },
    loose: "number",
  },
};
