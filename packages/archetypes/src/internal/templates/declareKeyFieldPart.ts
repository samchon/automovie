import type { IAutoMoviePartAssembly, IAutoMoviePartCopy, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyField } from "../../templates/mechanisms/AutoMovieArchetypeKeyField";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { mountParts } from "./mountParts";

/** Independent keys pressed along the local axes of their sockets. */
export function declareKeyFieldPart(input: AutoMovieArchetypeKeyField.IInput): IAutoMoviePartAssembly {
  const slots = new Map<string, IAutoMovieArchetypeMounted>();
  const rows: Partial<Pick<IAutoMoviePartAssembly, "uses" | "joins" | "controls" | "sites">>[] = [];
  for (const [name, key] of Object.entries(input.keys)) {
    if (key.type !== "pressed") {
      const cap: IAutoMovieArchetypeMounted.IMoving = {
        ...key,
        joint: { type: "slide", range: [0, key.stroke] },
      };
      slots.set(name, cap);
      continue;
    }

    // A moving key supplies its own axis and range. Only its base rests on the bed.
    const use: IAutoMoviePartUse = "part" in key.part ? key.part : AutoMovieArchetypePart.use(key.part);
    const demand = use.slot?.demand;
    const copies: IAutoMoviePartCopy[] = [];
    for (const { at, site, ...copy } of key.copies) {
      copies.push(copy);
      rows.push({
        joins: { [`key:${copy.key}`]: AutoMovieArchetypePart.fixed(at, AutoMovieArchetypePart.ref(name, "base", copy.key)) },
        controls: { [copy.key]: AutoMovieArchetypePart.ref(name, "press", copy.key) },
        sites: { [site]: AutoMovieArchetypePart.ref(name, "face", copy.key) },
      });
    }
    const row = AutoMovieArchetypePart.repeat({
      ...use,
      slot: {
        ...use.slot,
        demand: {
          ...demand,
          mount: "base",
          controls: { ...demand?.controls, press: { unit: "m" } },
          sites: { face: {}, ...demand?.sites },
        },
      },
    }, copies);
    rows.push({ uses: { [name]: row } });
  }
  return mountParts(input.base, input.body, Object.fromEntries(slots), input.publish ?? {}, rows);
}
