import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeCellFront } from "../../../templates/architecture/AutoMovieArchetypeCellFront";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Barred cell front with bars, braces and grip contacts. */
export function declareCellFrontPart(input: AutoMovieArchetypeCellFront.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 1.2;
  const height: M = input.height ?? 2.2;
  const diameter: M = input.diameter ?? 0.02;
  const brace: M = input.brace ?? 0.04;
  const flat: M = input.flat ?? 0.015;
  const mass: M = input.mass ?? 80;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const body = AutoMovieArchetypeBlock.part({ matter, width, height, depth: flat });
  const braceBlock = AutoMovieArchetypeBlock.part({ matter, width, height: brace, depth: brace });
  const gripSite = AutoMovieArchetypeContact.grip({
    length: height,
    radius: diameter,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const braceSite = AutoMovieArchetypeContact.edge({
    length: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: body.element,
    ports: {
      ...body.ports,
      brace: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
    },
    sites: {
      bar1: gripSite,
      bar2: gripSite,
      bar3: gripSite,
      bar4: gripSite,
      bar5: gripSite,
      brace: braceSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(surface),
      brace: AutoMovieArchetypePart.use(braceBlock),
    },
    joins: { braceOnBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("brace", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      brace: AutoMovieArchetypePart.ref("body", "brace"),
    },
    sites: {
      bar1: AutoMovieArchetypePart.ref("body", "bar1"),
      bar2: AutoMovieArchetypePart.ref("body", "bar2"),
      bar3: AutoMovieArchetypePart.ref("body", "bar3"),
      bar4: AutoMovieArchetypePart.ref("body", "bar4"),
      bar5: AutoMovieArchetypePart.ref("body", "bar5"),
      brace: AutoMovieArchetypePart.ref("body", "brace"),
    },
    totalKg: mass,
  });
}