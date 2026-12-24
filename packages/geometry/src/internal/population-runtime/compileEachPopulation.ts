import type { TellPopulation } from "./TellPopulation";
import { tellWithin } from "./tellWithin";

/**
 * Compile the named designs in the given order. With `tell`, a design that has
 * nothing to place is left out and told, and the others are compiled.
 */
export function compileEachPopulation<Design, Compiled>(
  designs: readonly { id: string; design: Design; path: string }[],
  compile: (design: Design, tell: TellPopulation | undefined) => Compiled,
  tell: TellPopulation | undefined,
): Readonly<Record<string, Compiled>> {
  const compiled: [string, Compiled][] = [];
  for (const { id, design, path } of designs) {
    const say: TellPopulation | undefined = tellWithin(tell, path);
    try {
      compiled.push([id, compile(design, say)]);
    } catch (error) {
      if (say === undefined) throw error;
      say({
        kind: "type",
        path: "",
        message: error instanceof Error ? error.message : String(error),
        value: id,
      });
    }
  }
  return Object.fromEntries(compiled);
}
