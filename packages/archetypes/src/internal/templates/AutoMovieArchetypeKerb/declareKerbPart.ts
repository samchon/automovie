import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeKerb } from "../../../templates/architecture/AutoMovieArchetypeKerb";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Kerb or step block with top and edge contacts. */
export function declareKerbPart(input: AutoMovieArchetypeKerb.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 1.0;
  const depth: M = input.depth ?? 0.25;
  const height: M = input.height ?? 0.15;
  const mass: M = input.mass ?? 60;
  const matter = { material: "stone", weight: { type: "allocated" as const, density: 2400 } };
  const raw = AutoMovieArchetypeBlock.part({ matter, width: length, height, depth });
  const top = AutoMovieArchetypeContact.top({ width: length, depth, frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const edge = AutoMovieArchetypeContact.edge({ length, frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) });
  const body = AutoMovieArchetypePart.leaf({
    element: raw.element,
    ports: { ...raw.ports, edge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both") },
    sites: { top, edge },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("body", "top"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}