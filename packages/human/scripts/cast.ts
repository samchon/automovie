import { HUMAN_CAPTURE_ADULT_AGE } from "../src/executable/capture/HUMAN_CAPTURE_ADULT_AGE.ts";
import { HUMAN_CAST } from "../src/executable/capture/people/HUMAN_CAST.ts";

type Person = (typeof HUMAN_CAST)[string];

interface IPageMember {
  readonly id: string;
  readonly name: string;
  readonly massKg?: Person["massKg"];
  readonly parameters?: Person["parameters"];
}

/** Select adults for a static page, keeping the requested order and excluding test metadata. */
function main(args: readonly string[]): void {
  const adults: Map<string, Person> = new Map(
    Object.entries(HUMAN_CAST).filter(([, person]: [string, Person]): boolean =>
      (person.parameters.body.ageYears ?? 0) >= HUMAN_CAPTURE_ADULT_AGE,
    ),
  );
  const list: boolean = args.length === 1 && args[0] === "--list";
  const ids: readonly string[] = list || !args.length ? [...adults.keys()] : args;
  for (const id of ids)
    if (!adults.has(id)) {
      process.stderr.write(`No adult cast member named ${JSON.stringify(id)}.\n`);
      process.exitCode = 1;
    }
  if (process.exitCode) return;
  process.stdout.write(JSON.stringify(ids.map((id: string): IPageMember => {
    const { name, massKg, parameters }: Person = adults.get(id)!;
    return list ? { id, name } : { id, name, massKg, parameters };
  })));
}

main(process.argv.slice(2));
