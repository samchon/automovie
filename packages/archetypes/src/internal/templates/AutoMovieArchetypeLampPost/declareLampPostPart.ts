import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeLampPost } from "../../../templates/architecture/AutoMovieArchetypeLampPost";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Lamp post with base, turned shaft, luminaire and light site. */
export function declareLampPostPart(input: AutoMovieArchetypeLampPost.IPartParams = {}): IAutoMoviePartAssembly {
  const base: M = input.base ?? 0.18;
  const baseHeight: M = input.baseHeight ?? 0.12;
  const diameter: M = input.diameter ?? 0.08;
  const head: M = input.head ?? 0.25;
  const headHeight: M = input.headHeight ?? 0.12;
  const height: M = input.height ?? 4.0;
  const mass: M = input.mass ?? 90;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const baseBlock = AutoMovieArchetypeBlock.part({ matter, width: base, height: baseHeight, depth: base });
  const shaft = AutoMovieArchetypeTurned.solid({ matter, stations: [{ y: 0, radius }, { y: height, radius }] });
  const headBlock = AutoMovieArchetypeBlock.part({ matter, width: head, height: headHeight, depth: head });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const point = AutoMovieArchetypeContact.point({ frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const shaftLeaf = AutoMovieArchetypePart.leaf({
    element: shaft.element,
    ports: { ...shaft.ports, post: AutoMovieArchetypeLocalFrame.port(up, "both"), light: AutoMovieArchetypeLocalFrame.port(up, "both") },
    sites: { post: point, light: point },
  });
  return AutoMovieArchetypePart.assemble({
    base: "base",
    uses: {
      base: AutoMovieArchetypePart.use(baseBlock),
      shaft: AutoMovieArchetypePart.use(shaftLeaf),
      head: AutoMovieArchetypePart.use(headBlock),
    },
    joins: {
      shaftOnBase: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "top"), AutoMovieArchetypePart.ref("shaft", "base")),
      headOnShaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("shaft", "top"), AutoMovieArchetypePart.ref("head", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("base", "base"),
      post: AutoMovieArchetypePart.ref("shaft", "post"),
      light: AutoMovieArchetypePart.ref("shaft", "light"),
    },
    sites: {
      post: AutoMovieArchetypePart.ref("shaft", "post"),
      light: AutoMovieArchetypePart.ref("shaft", "light"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}