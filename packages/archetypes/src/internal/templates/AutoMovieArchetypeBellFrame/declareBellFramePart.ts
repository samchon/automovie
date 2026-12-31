import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeBellFrame } from "../../../templates/architecture/AutoMovieArchetypeBellFrame";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Open timber bell frame with a hanging bell, clapper and lip. */
export function declareBellFramePart(input: AutoMovieArchetypeBellFrame.IPartParams = {}): IAutoMoviePartAssembly {
  const span: M = input.span ?? 1.2;
  const height: M = input.height ?? 1.8;
  const beam: M = input.beam ?? 0.12;
  const bellDiameter: M = input.bellDiameter ?? 0.45;
  const bellHeight: M = input.bellHeight ?? 0.4;
  const mass: M = input.mass ?? 180;
  const frameMatter = { material: "oak", weight: { type: "allocated" as const, density: 750 } };
  const bellMatter = { material: "bronze", weight: { type: "allocated" as const, density: 8800 } };
  const frame = AutoMovieArchetypeBlock.part({ matter: frameMatter, width: span, height, depth: beam });
  const bell = AutoMovieArchetypeTurned.cone({ matter: bellMatter, radius: bellDiameter, height: bellHeight, by: "apex" });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const clapperSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }),
  });
  const face = AutoMovieArchetypePart.leaf({
    element: frame.element,
    ports: { ...frame.ports, clapper: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "both") },
    sites: {
      step: point,
      bell: point,
      clapper: clapperSite,
      lip: point,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(face),
      bell: AutoMovieArchetypePart.use(bell),
    },
    joins: { bellOnFrame: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "top"), AutoMovieArchetypePart.ref("bell", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      bell: AutoMovieArchetypePart.ref("bell", "base"),
      clapper: AutoMovieArchetypePart.ref("frame", "clapper"),
    },
    sites: {
      step: AutoMovieArchetypePart.ref("frame", "step"),
      bell: AutoMovieArchetypePart.ref("frame", "bell"),
      clapper: AutoMovieArchetypePart.ref("frame", "clapper"),
      lip: AutoMovieArchetypePart.ref("frame", "lip"),
    },
    totalKg: mass,
  });
}