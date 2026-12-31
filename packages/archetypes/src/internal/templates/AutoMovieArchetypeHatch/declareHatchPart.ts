import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeHatch } from "../../../templates/architecture/AutoMovieArchetypeHatch";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Roof hatch curb and cover with hinge, push and mouth contacts. */
export function declareHatchPart(input: AutoMovieArchetypeHatch.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.8;
  const depth: M = input.depth ?? 0.8;
  const height: M = input.height ?? 0.15;
  const cover: M = input.cover ?? 0.05;
  const mass: M = input.mass ?? 66.5;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const curbBlock = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const coverBlock = AutoMovieArchetypeBlock.part({ matter, width, height: cover, depth });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const down = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]);
  const mouth = AutoMovieArchetypeContact.opening({ width, height, depth, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }) });
  const push = AutoMovieArchetypeContact.point({ frame: down, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const hinge = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "max", z: "center" }) });
  const curbLeaf = AutoMovieArchetypePart.leaf({
    element: curbBlock.element,
    ports: {
      ...curbBlock.ports,
      mouth: AutoMovieArchetypeLocalFrame.port(up, "both"),
      push: AutoMovieArchetypeLocalFrame.port(down, "both"),
      hinge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
    },
    sites: { mouth, push, hinge },
  });
  return AutoMovieArchetypePart.assemble({
    base: "curb",
    uses: {
      curb: AutoMovieArchetypePart.use(curbLeaf),
      cover: AutoMovieArchetypePart.use(coverBlock),
    },
    joins: { coverOnCurb: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("curb", "top"), AutoMovieArchetypePart.ref("cover", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("curb", "base"),
      mouth: AutoMovieArchetypePart.ref("curb", "mouth"),
      push: AutoMovieArchetypePart.ref("curb", "push"),
      hinge: AutoMovieArchetypePart.ref("curb", "hinge"),
    },
    sites: {
      hinge: AutoMovieArchetypePart.ref("curb", "hinge"),
      push: AutoMovieArchetypePart.ref("curb", "push"),
      mouth: AutoMovieArchetypePart.ref("curb", "mouth"),
    },
    totalKg: mass,
  });
}