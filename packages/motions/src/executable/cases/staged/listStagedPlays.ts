import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

/**
 * The plays of one integration file.
 *
 * The files `stagedCases.families.*` play the first case of every family with one person. With
 * `MOTION_CASE_PLAY=all` they play all of its cases, each with every unlike person. The files
 * `stagedCases.witnesses.*` play {@link listStagedPlays.WITNESSES}, which the others leave out.
 *
 * @param file Number of the file in its suite, counted from 0.
 */
export async function listStagedPlays(
  suite: listStagedPlays.Suite, file: number, every: boolean = process.env.MOTION_CASE_PLAY === "all",
): Promise<readonly listStagedPlays.IPlay[]> {
  const files: number = listStagedPlays.FILES[suite];
  if (suite === "witnesses") {
    const plays = await Promise.all(listStagedPlays.WITNESSES.map(async ({ family, name, people }): Promise<readonly listStagedPlays.IPlay[]> => {
      const one: IStagedCase | undefined = (await listStagedCases.family(family)).find((each) => each.name === name);
      if (one === undefined) throw new Error(`The family ${family} has no case ${name}.`);
      return people.map((person) => play(one, person));
    }));
    return plays.flat().filter((_, index) => index % files === file);
  }
  const witnesses: ReadonlySet<string> = new Set(listStagedPlays.WITNESSES.map(({ name }) => name));
  const families: readonly string[] = listStagedCases.families().filter((_, index) => index % files === file);
  const plays = await Promise.all(families.map(async (family): Promise<readonly listStagedPlays.IPlay[]> => {
    const cases: readonly IStagedCase[] = await listStagedCases.family(family);
    return (every ? cases : cases.slice(0, 1))
      .filter(({ name }) => !witnesses.has(name))
      .flatMap((one) => (every && one.invariant !== true ? UNLIKE_PEOPLE : UNLIKE_PEOPLE.slice(0, 1)).map((person) => play(one, person)));
  }));
  return plays.flat();
}
export namespace listStagedPlays {
  /** What the files of a suite play. */
  export type Suite = "families" | "witnesses";

  /** One case with one person in it, which is one test. */
  export interface IPlay {
    /** Unique among the plays. */
    readonly name: string;
    readonly one: IStagedCase;
    readonly person: IStagedCase.PersonName;
  }

  /** A case that is always played, and with whom. */
  export interface IWitness {
    readonly family: string;
    readonly name: string;
    readonly people: readonly IStagedCase.PersonName[];
  }

  /** Number of files of each suite, so many that each ends inside the limit of a file even where every test takes the whole limit of a test. */
  export const FILES: Readonly<Record<Suite, number>> = { families: 26, witnesses: 5 };

  /**
   * Cases of each physical domain whose outcome depends on the proportions, with every unlike
   * person, and outcomes that no first case of a family has: a way down, a heavy load, a refusal
   * and an act that is cut before its grip.
   */
  export const WITNESSES: readonly IWitness[] = [
    { family: "exchange", name: "exchange-handshake-alike", people: UNLIKE_PEOPLE },
    { family: "seated", name: "seated-mount-stool", people: UNLIKE_PEOPLE },
    { family: "throw", name: "throw-object-underarm", people: UNLIKE_PEOPLE },
    { family: "reach", name: "reach-low", people: UNLIKE_PEOPLE },
    { family: "locomotion", name: "locomotion-travel-run", people: UNLIKE_PEOPLE },
    { family: "carrying", name: "carry-box", people: UNLIKE_PEOPLE },
    { family: "climb", name: "climb-ladder-up", people: UNLIKE_PEOPLE },
    { family: "handling", name: "handling-pick-up-carried", people: UNLIKE_PEOPLE },
    { family: "dress", name: "dress-hat", people: UNLIKE_PEOPLE },
    { family: "climb", name: "climb-ladder-down", people: UNLIKE_PEOPLE.slice(0, 1) },
    { family: "carrying", name: "carry-box-heavy", people: UNLIKE_PEOPLE.slice(0, 1) },
    { family: "exchange", name: "exchange-handshake-offer-refused", people: UNLIKE_PEOPLE.slice(0, 1) },
    { family: "handling", name: "handling-pick-up-cut-before-grip", people: UNLIKE_PEOPLE.slice(0, 1) },
  ];
}

function play(one: IStagedCase, person: IStagedCase.PersonName): listStagedPlays.IPlay {
  return { name: `${one.name} by ${person}`, one, person };
}
