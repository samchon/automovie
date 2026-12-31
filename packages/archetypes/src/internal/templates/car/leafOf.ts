import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { Frame } from "./Frame";
import type { Matter } from "./Matter";
import type { Site } from "./Site";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";

/** Create a leaf with an identity base port and optional sites/drawing. */
export function leafOf(
  shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
  matter: Matter,
  options?: {
    readonly baseFrame?: Frame;
    readonly sites?: Readonly<Record<string, Site>>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...matter, shape },
    ports: {
      base: mkPort(options?.baseFrame ?? identityFrame()),
      ...(options?.ports ?? {}),
    },
    ...(options?.sites === undefined ? {} : { sites: options.sites }),
    ...(options?.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}
