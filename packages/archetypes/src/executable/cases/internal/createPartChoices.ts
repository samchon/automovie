import type { IArchetypeCall } from "./IArchetypeCall";
import type { IPartChoice } from "./IPartChoice";
import type { ISourceNode } from "./ISourceNode";
import type { ISourcePlace } from "./ISourcePlace";
import { createSourceLoader } from "./createSourceLoader";
import { createSourceTypes } from "./createSourceTypes";
import { findSourceName } from "./findSourceName";
import { readArchetypeSources } from "./readArchetypeSources";

/**
 * Lists every choice that the public type of a part offers, without running the part.
 *
 * Each member of a union is a start of its own. From a start one input varies at a time, so two
 * inputs meet only where the type itself joins them.
 */
export function createPartChoices(): (
  call: Pick<IArchetypeCall, "module" | "exportName" | "method">,
) => readonly IPartChoice[] {
  const load = createSourceLoader(readArchetypeSources([]));
  const types = createSourceTypes(load);

  return ({ module, exportName, method }) => {
    const file = load(`src/${module}`);
    if (file === null || method === null) return [];
    const word = (name: string): ISourceNode => ({ type: "Identifier", start: 0, name });
    const found: ISourcePlace | null = findSourceName(
      load,
      { type: "TSQualifiedName", start: 0, left: word(exportName), right: word(method) },
      { node: file.body[0]!, module: file, block: null, bound: new Map() },
    );
    const call: ISourcePlace | null =
      found?.node.type === "VariableDeclarator" ? types.value(found) : found;
    if (call === null) return [];
    const first = (call.node["params"] as ISourceNode[] | undefined)?.[0];
    const parameter = first?.type === "AssignmentPattern" ? (first["left"] as ISourceNode) : first;
    const written = parameter?.["typeAnnotation"] as ISourceNode | null | undefined;
    const forms: readonly Offered[] = written === null || written === undefined
      ? [new Map()]
      : types
        .forms({ ...call, node: written["typeAnnotation"] as ISourceNode })
        .flatMap((form): Offered[] => {
          const offered: Map<string, IOffer> = new Map();
          for (const [key, { types: all, required }] of form) {
            if (UNSHAPED.has(key)) continue;
            const sets = all.map(types.choices).filter(({ size }) => size > 0);
            if (sets.length === 0) continue;
            const values = [...sets[0]!].filter((value) => sets.every((set) => set.has(value)));
            // No call satisfies both types.
            if (values.length === 0) return [];
            offered.set(key, { values, required });
          }
          return [offered];
        });

    const choices: Map<string, IPartChoice> = new Map();
    for (const form of forms) {
      const start: Record<string, Value> = {};
      for (const [key, { values, required }] of form)
        if (required || (values.length === 1 && separates(forms, key, values[0]!)))
          start[key] = values[0]!;
      const from: string = nameOf(start);
      if (!choices.has(from)) choices.set(from, { name: from, input: start });
      for (const [axis, { values }] of form)
        for (const value of values) {
          if (start[axis] === value) continue;
          const input = { ...start, [axis]: value };
          const name: string = nameOf(input);
          if (!choices.has(name)) choices.set(name, { name, input, varies: { axis, from } });
        }
    }
    return [...choices.values()];
  };
}

/**
 * Inputs that change no joint, site, solid or drawn surface. A matter changes the weight and the
 * color alone, and `detail` is what the check itself varies.
 */
const UNSHAPED: ReadonlySet<string> = new Set(["detail", "matter"]);

type Value = string | number | boolean;

/** The values that one input takes in one member of the type. */
interface IOffer {
  readonly values: readonly Value[];
  readonly required: boolean;
}

type Offered = ReadonlyMap<string, IOffer>;

/** Whether another member of the type offers other values for the input, and not this one. */
function separates(forms: readonly Offered[], key: string, value: Value): boolean {
  return forms.some((form) => {
    const offer: IOffer | undefined = form.get(key);
    return offer !== undefined && !offer.values.includes(value);
  });
}

function nameOf(input: Readonly<Record<string, Value>>): string {
  return Object.entries(input).map(([key, value]) => `${key}=${value}`).join(" ") || "default";
}
