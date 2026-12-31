import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeBathtub } from "../../../templates/architecture/AutoMovieArchetypeBathtub";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Wall-backed bathtub with rim, apron and well contact sites. */
export function declareBathtubPart(input: AutoMovieArchetypeBathtub.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 1.7;
  const width: M = input.width ?? 0.75;
  const rim: M = input.rim ?? 0.58;
  const wellDepth: M = input.wellDepth ?? 0.4;
  const wellLength: M = input.wellLength ?? 1.4;
  const wellWidth: M = input.wellWidth ?? 0.55;
  const mass: M = input.mass ?? 120;
  const matter = { material: "castIron", weight: { type: "allocated" as const, density: 7200 } };
  const raw = AutoMovieArchetypeBlock.part({ matter, width: length, height: rim, depth: width });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const endWall = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const body = AutoMovieArchetypePart.leaf({
    element: raw.element,
    ports: { ...raw.ports, edge: AutoMovieArchetypeLocalFrame.port(front, "both") },
    sites: {
      top: AutoMovieArchetypeContact.top({ width: length, depth: width, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) }),
      edge: AutoMovieArchetypeContact.edge({ length, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) }),
      bottom: AutoMovieArchetypeContact.pad({ width: wellLength, depth: wellWidth, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }) }),
      seat: AutoMovieArchetypeContact.seat({ width: wellWidth, depth: wellLength, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }) }),
      backrest: AutoMovieArchetypeContact.pad({ width: wellWidth, depth: wellDepth, frame: endWall, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }) }),
    },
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
      bottom: AutoMovieArchetypePart.ref("body", "bottom"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      backrest: AutoMovieArchetypePart.ref("body", "backrest"),
    },
    totalKg: mass,
  });
}