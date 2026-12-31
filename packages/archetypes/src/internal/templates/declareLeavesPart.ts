import type { IAutoMoviePartAssembly, IAutoMoviePartGuide } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import type { AutoMovieArchetypeLeaves } from "../../templates/mechanisms/AutoMovieArchetypeLeaves";
import { mountParts } from "./mountParts";

/** Hinged leaves with separate travel and a rest coordinate at each pivot. */
export function declareLeavesPart(input: AutoMovieArchetypeLeaves.IInput): IAutoMoviePartAssembly {
  const slots: Record<string, IAutoMovieArchetypeMounted.IMoving> = {};
  const guides: IAutoMoviePartGuide[] = [];
  for (const [key, { swing, home, stops, guide, ...leaf }] of Object.entries(input.leaves)) {
    slots[key] = {
      ...leaf,
      joint: {
        type: "hinge",
        range: swing,
        ...(home === undefined ? {} : { home }),
        ...(stops === undefined ? {} : { stops }),
      },
    };
    if (guide !== undefined)
      for (const copy of "use" in leaf.at ? [undefined] : Object.keys(leaf.at.copies))
        guides.push({
          a: guide.on,
          b: AutoMovieArchetypePart.ref(key, guide.port, copy),
          gap: guide.gap,
        });
  }
  const assembly = mountParts(input.base, input.body, slots, input.publish ?? {});
  return guides.length === 0
    ? assembly
    : { ...assembly, guides: [...(assembly.guides ?? []), ...guides] };
}
