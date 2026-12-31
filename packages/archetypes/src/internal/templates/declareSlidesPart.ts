import type { IAutoMoviePartAssembly, IAutoMoviePartGuide } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import type { AutoMovieArchetypeSlides } from "../../templates/mechanisms/AutoMovieArchetypeSlides";
import { mountParts } from "./mountParts";

/** Sliding members with separate travel and a rest coordinate at each rail. */
export function declareSlidesPart(input: AutoMovieArchetypeSlides.IInput): IAutoMoviePartAssembly {
  const slots: Record<string, IAutoMovieArchetypeMounted.IMoving> = {};
  const guides: IAutoMoviePartGuide[] = [];
  for (const [key, { travel, home, stops, guide, ...slide }] of Object.entries(input.slides)) {
    slots[key] = {
      ...slide,
      joint: {
        type: "slide",
        range: travel,
        ...(home === undefined ? {} : { home }),
        ...(stops === undefined ? {} : { stops }),
      },
    };
    if (guide !== undefined)
      for (const copy of "use" in slide.at ? [undefined] : Object.keys(slide.at.copies))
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
