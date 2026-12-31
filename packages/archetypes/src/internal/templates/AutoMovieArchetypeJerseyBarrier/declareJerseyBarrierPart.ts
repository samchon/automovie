import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeJerseyBarrier } from "../../../templates/architecture/AutoMovieArchetypeJerseyBarrier";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Jersey barrier with top and edge contacts. */
export function declareJerseyBarrierPart(input: AutoMovieArchetypeJerseyBarrier.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 2.0;
  const width: M = input.width ?? 0.6;
  const height: M = input.height ?? 0.8;
  const mass: M = input.mass ?? 400;
  const matter = { material: "concrete", weight: { type: "allocated" as const, density: 2400 } };
  const raw = AutoMovieArchetypeBlock.part({ matter, width: length, height, depth: width });
  const top = AutoMovieArchetypeContact.top({ width: length, depth: width, frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const edge = AutoMovieArchetypeContact.edge({ length, frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) });
  const body = AutoMovieArchetypePart.leaf({
    element: raw.element,
    ports: { ...raw.ports, edge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both") },
    sites: { edge, top },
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
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      top: AutoMovieArchetypePart.ref("body", "top"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}