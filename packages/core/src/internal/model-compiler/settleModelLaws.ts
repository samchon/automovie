import type { IModelSelection } from "./IModelSelection";
import { collectModelLawDimensions } from "./collectModelLawDimensions";
import { createModelError } from "./createModelError";
import { evaluateModelLaw } from "./evaluateModelLaw";

/**
 * Give every dimension that follows from others its value, each once those it
 * reads are known.
 *
 * @param family The family's name, which a finding carries.
 * @param selection The selected options and every drawn value; the laws' values
 *   are added, or a finding for one that is not finite.
 * @throws {Error} If a law reads a dimension this variant lacks, or laws read
 *   each other.
 */
export function settleModelLaws(
  family: string,
  { laws, values, errors }: IModelSelection,
): void {
  const open: Map<string, ReadonlySet<string>> = new Map();
  for (const [name, { terms }] of Object.entries(laws)) {
    const reads: Set<string> = new Set();
    collectModelLawDimensions(terms, reads);
    open.set(name, reads);
  }
  while (open.size !== 0) {
    const size: number = open.size;
    for (const [name, reads] of open) {
      if (![...reads].every((read) => Object.hasOwn(values, read))) continue;
      open.delete(name);
      const { terms, most } = laws[name]!;
      const value: number = Math.min(evaluateModelLaw(terms, values), most ?? Infinity);
      values[name] = value;
      if (!Number.isFinite(value))
        errors.push(
          createModelError({
            kind: "parameter",
            archetype: family,
            axis: name,
            value,
            reason: `${name} follows from ${[...reads].join(", ")}, which give it no finite value`,
            fix: `change ${[...reads].join(" or ")}`,
          }),
        );
    }
    if (open.size === size) {
      const [name, reads]: [string, ReadonlySet<string>] = [...open][0]!;
      throw new Error(
        `Model ${family} takes ${name} from ${[...reads].join(", ")}, which this variant does not decide`,
      );
    }
  }
}
