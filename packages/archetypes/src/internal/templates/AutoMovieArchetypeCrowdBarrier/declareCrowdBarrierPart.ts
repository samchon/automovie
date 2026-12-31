import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeCrowdBarrier } from "../../../templates/architecture/AutoMovieArchetypeCrowdBarrier";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Modular crowd control barrier with rail, posts and feet. */
export function declareCrowdBarrierPart(input: AutoMovieArchetypeCrowdBarrier.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 2.3;
  const tube: M = input.tube ?? 0.038;
  const foot: M = input.foot ?? 0.3;
  const mass: M = input.mass ?? 20;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const topRail = AutoMovieArchetypeBlock.part({ matter, width: length, height: tube, depth: tube });
  const footBlock = AutoMovieArchetypeBlock.part({ matter, width: foot, height: tube, depth: foot });
  const railSite = AutoMovieArchetypeContact.edge({
    length,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: topRail.element,
    ports: { ...topRail.ports, rail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both") },
    sites: { rail: railSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: {
      rail: AutoMovieArchetypePart.use(body),
      footLeft: AutoMovieArchetypePart.use(footBlock),
      footRight: AutoMovieArchetypePart.use(footBlock),
    },
    joins: {
      leftFoot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "left"), AutoMovieArchetypePart.ref("footLeft", "base")),
      rightFoot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "right"), AutoMovieArchetypePart.ref("footRight", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("rail", "base"),
      rail: AutoMovieArchetypePart.ref("rail", "rail"),
      top: AutoMovieArchetypePart.ref("rail", "top"),
    },
    sites: { rail: AutoMovieArchetypePart.ref("rail", "rail") },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}