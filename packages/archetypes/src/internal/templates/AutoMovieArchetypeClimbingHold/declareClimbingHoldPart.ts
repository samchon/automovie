import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeClimbingHold } from "../../../templates/architecture/AutoMovieArchetypeClimbingHold";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Sculpted climbing hold with grip and toe contacts. */
export function declareClimbingHoldPart(input: AutoMovieArchetypeClimbingHold.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.18;
  const rise: M = input.rise ?? 0.1;
  const depth: M = input.depth ?? 0.12;
  const mass: M = input.mass ?? 2;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 1100 } };
  const raw = AutoMovieArchetypeBlock.part({ matter, width, height: rise, depth, by: "back" });
  const gripSite = AutoMovieArchetypeContact.grip({
    length: width,
    radius: rise,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const toeSite = AutoMovieArchetypeContact.tip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: raw.element,
    ports: {
      ...raw.ports,
      grip: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      toe: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
    },
    sites: { grip: gripSite, toe: toeSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      toe: AutoMovieArchetypePart.ref("body", "toe"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      toe: AutoMovieArchetypePart.ref("body", "toe"),
    },
    totalKg: mass,
  });
}