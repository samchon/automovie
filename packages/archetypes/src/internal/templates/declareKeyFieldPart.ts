import type { IAutoMoviePartAssembly, IAutoMoviePartCopy, IAutoMoviePartUse } from "@automovie/interface";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeKeyField as Local } from "../../templates/AutoMovieArchetypeKeyField";

/** Independent keys pressed along the local axes of their sockets. */
export function declareKeyFieldPart(input: Local.IInput): IAutoMoviePartAssembly {
  const slots = new Map<string, IMountedPart>();
  const rows: Partial<Pick<IAutoMoviePartAssembly, "uses" | "joins" | "controls" | "sites">>[] = [];
  for (const [name, key] of Object.entries(input.keys)) {
    if (key.type !== "pressed") {
      slots.set(name, { ...key, joint: { type: "slide", range: [0, key.stroke] } });
      continue;
    }

    // A moving key supplies its own axis and range. Only its base rests on the bed.
    const use: IAutoMoviePartUse = "part" in key.part ? key.part : A.use(key.part);
    const demand = use.slot?.demand;
    const copies: IAutoMoviePartCopy[] = [];
    for (const { at, ...copy } of key.copies) {
      copies.push(copy);
      rows.push({
        joins: { [`key:${copy.key}`]: A.fixed(at, A.ref(name, "base", copy.key)) },
        controls: { [copy.key]: A.ref(name, "press", copy.key) },
        sites: { [copy.key]: A.ref(name, "face", copy.key) },
      });
    }
    const row = A.repeat({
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
