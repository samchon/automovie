import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFrame } from "../../../../templates/mechanisms/AutoMovieArchetypeFrame";
import { authoredDraw } from "../device-parts/authoredDraw";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";

/** Bind the active dimensions on the fixed frame so the compiler checks the assembled fit. */
export function declareTubularAid(
  family: string,
  bindings: Readonly<Record<string, IObjectPart.Measure>>,
  constraints: readonly IAutoMovieModelConstraint[],
  input: IObjectPart,
  units: Readonly<Partial<Record<string, AutoMovieModelUnit>>> = {},
): IAutoMoviePartAssembly {
  const measures: Record<string, AutoMovieModelUnit> = {};
  for (const key of Object.keys(bindings)) measures[key] = units[key] ?? "m";
  const { handle, ...components } = input.components ?? {};
  const assembly: IAutoMoviePartAssembly = declareObjectPart(handle === undefined ? input : {
    ...input,
    components,
    ports: { ...input.ports, handleSocket: { at: handle.at, turn: handle.turn } },
  });
  const base: IAutoMoviePartUse = assembly.uses[assembly.base]!;
  const body: IAutoMoviePartUse = AutoMovieArchetypePart.use(base.part, {
    ...base,
    draw: authoredDraw(family, measures, {}, undefined, constraints),
    bindings,
  });
  if (handle === undefined)
    return AutoMovieArchetypePart.assemble({
      ...assembly,
      uses: { ...assembly.uses, [assembly.base]: body },
    });

  const { handleSocket: _socket, ...ports } = assembly.ports!;
  const mounted: IAutoMoviePartAssembly = AutoMovieArchetypeFrame.part({
    base: assembly.base,
    body,
    members: {
      handle: {
        part: handle.part,
        at: AutoMovieArchetypePart.ref(assembly.base, "handleSocket"),
        demand: { mount: "base", sites: { grip: {} } },
        joinName: "handleMount",
        publish: { sites: handle.sites },
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    ...assembly,
    ports,
    uses: { ...assembly.uses, ...mounted.uses },
    joins: { ...assembly.joins, ...mounted.joins },
    sites: { ...assembly.sites, ...mounted.sites },
  });
}
