import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { parseArgs } from "node:util";

import { HumanPopulationBuild } from "./population/HumanPopulationBuild";

/**
 * Print one person of the survey population as public Human parameters, lengths
 * to a hundredth of a millimetre, with the body mass in kilograms.
 *
 * `node:person --sex=female --stature=-1 --bmi=1` holds the woman's stature one
 * standard deviation below its mean and her body mass index one above. Every
 * measure without a driver takes its conditional mean.
 */
export function motionPerson(argv: string[]): void {
  const { values } = parseArgs({
    args: argv.filter((argument: string): boolean => argument !== "--"),
    options: {
      sex: { type: "string" },
      stature: { type: "string" },
      bmi: { type: "string" },
    },
  });
  const sex: string | undefined = values.sex;
  if (sex !== "female" && sex !== "male")
    throw new Error("--sex takes female or male");
  function deviate(text: string | undefined): number | undefined {
    return text === undefined ? undefined : Number(text);
  }
  const person: {
    parameters: IAutoMovieHumanParameters;
    massKg: number;
  } = HumanPopulationBuild.subject({
    name: "person",
    sex,
    core: false,
    drivers: { stature: deviate(values.stature), bmi: deviate(values.bmi) },
  });
  console.log(
    JSON.stringify(
      person,
      (_key: string, value: unknown): unknown =>
        typeof value === "number" ? Math.round(value * 100) / 100 : value,
      2,
    ),
  );
}

motionPerson(process.argv.slice(2));
