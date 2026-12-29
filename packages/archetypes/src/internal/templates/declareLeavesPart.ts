import type { IAutoMoviePartAssembly, IAutoMoviePartAxis } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeLeaves as Local } from "../../templates/AutoMovieArchetypeLeaves";

/** Drawn presets may bind a travel limit to one of their named dimensions. */
type Leaf = Omit<IMountedPart, "joint"> & {
  readonly swing: Exclude<IAutoMoviePartAxis["range"], "endless">;
  readonly home?: IAutoMoviePartAxis["home"];
};

/** Hinged leaves with separate travel and a rest coordinate at each pivot. */
export function declareLeavesPart(
  input: Omit<Local.IInput, "leaves"> & { readonly leaves: Readonly<Record<string, Leaf>> },
): IAutoMoviePartAssembly {
  const slots: Record<string, IMountedPart> = {};
  for (const [key, { swing, home, ...leaf }] of Object.entries(input.leaves))
    slots[key] = { ...leaf, joint: { type: "hinge", range: swing, ...(home === undefined ? {} : { home }) } };
  return mountParts(input.base, input.body, slots, input.publish ?? {});
}
