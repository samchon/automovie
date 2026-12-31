import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { forwarded } from "./forwarded";
import { passedOn } from "./passedOn";

/** Select a whole assembly when a catalogue entry supplies its own material or construction. */
export function catalogueAssembly<Name extends string>(
  family: string,
  model: string,
  rows: Readonly<Record<Name, unknown>>,
  declare: (name: Name) => IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const names = Object.keys(rows) as Name[];
  const variants = names.map((option): IAutoMoviePartAssembly.IVariant => {
    const part = declare(option);
    return {
      when: { axis: "model", option },
      uses: { selected: AutoMovieArchetypePart.use(part) },
      ...forwarded("selected", part),
    };
  });
  return passedOn(AutoMovieArchetypePart.assemble({ base: "selected", uses: {}, joins: {}, variants }), {
    draw: {
      family,
      units: {},
      choices: { model: { value: model, options: Object.fromEntries(names.map((name) => [name, {}])) } },
    },
  });
}
