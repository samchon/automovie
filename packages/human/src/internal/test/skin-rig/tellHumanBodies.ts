/**
 * Print the hip and the leg of people by numbers, before the parts of their skin are joined.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanBodies.ts brief averageWoman heavyMan`
 * from packages/human. `brief` leaves the tables of the levels out, `full` prints them. Without a name it reads everybody.
 */
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "./IHumanTestBody";
import { drawHumanTestBody } from "./drawHumanTestBody";
import { readHumanTestHip } from "./readHumanTestHip";
import { readHumanTestLeg } from "./readHumanTestLeg";
import { tellHumanTestHip } from "./tellHumanTestHip";
import { tellHumanTestLeg } from "./tellHumanTestLeg";

const PEOPLE: ReadonlyMap<string, IAutoMovieHumanParameters> = new Map([
  ...Object.entries(HUMAN_TEST_PEOPLE).map(([name, { params }]) => [name, params] as const),
  ["F1", F1_PARAMETERS] as const,
  ...Object.entries(HUMAN_CAST).map(([name, { parameters }]) => [name, parameters] as const),
]);

/** A line of a table of levels, which a brief reading leaves out. */
const ROW: RegExp = /^(?:level:|\d+: )/u;

function main([form, ...names]: readonly string[]): void {
  for (const name of names.length ? names : PEOPLE.keys()) {
    const drawn: IHumanTestBody = drawHumanTestBody(PEOPLE.get(name)!);
    const lines: string[] = [
      ...tellHumanTestHip(drawn, readHumanTestHip(drawn)).split("\n"),
      ...tellHumanTestLeg(drawn, readHumanTestLeg(drawn)).split("\n"),
    ];
    console.log([`== ${name}`, ...(form === "full" ? lines : lines.filter((line) => !ROW.test(line)))].join("\n"));
  }
}

main(process.argv.slice(2));
