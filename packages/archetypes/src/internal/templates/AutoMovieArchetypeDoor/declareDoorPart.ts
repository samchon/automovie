import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeDoor } from "../../../templates/architecture/AutoMovieArchetypeDoor";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Framed hinged or sliding door with leaf, aperture and hardware contacts. */
export function declareDoorPart(input: AutoMovieArchetypeDoor.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.9;
  const height: M = input.height ?? 2.1;
  const thickness: M = input.thickness ?? 0.045;
  const swing: M = input.swing ?? 90;
  const mass: M = input.mass ?? 30;
  const matter = { material: "wood", weight: { type: "allocated" as const, density: 750 } };
  const leafBlock = AutoMovieArchetypeBlock.part({ matter, width, height, depth: thickness });
  const frame = AutoMovieArchetypePart.frame({
    hinge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "support"),
  });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const hingeSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const slideSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 1, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const pushSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "min" }),
  });
  const leaf = AutoMovieArchetypePart.leaf({
    element: leafBlock.element,
    ports: {
      ...leafBlock.ports,
      hinge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      pull: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      push: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]), "both"),
      aperture: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      leaf: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      slide: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 1, 0]), "both"),
    },
    sites: {
      hinge: hingeSite,
      leaf: point,
      slide: slideSite,
      aperture: point,
      pull: point,
      push: pushSite,
      latch: point,
      keyhole: point,
      deadboltThumbturn: point,
      deadbolt: point,
      latchBolt: point,
      knockPanel: point,
    },
  });
  const sliding = input.kind === "sliding";
  const joins: IAutoMoviePartAssembly["joins"] = sliding
    ? { slide: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "hinge"), AutoMovieArchetypePart.ref("leaf", "slide"), [0, width]) }
    : { hinge: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "hinge"), AutoMovieArchetypePart.ref("leaf", "hinge"), [0, swing]) };
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      leaf: AutoMovieArchetypePart.use(leaf),
    },
    joins,
    controls: sliding ? { hinge: { joint: "slide" } } : { hinge: { joint: "hinge" } },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      leaf: AutoMovieArchetypePart.ref("leaf", "leaf"),
      aperture: AutoMovieArchetypePart.ref("leaf", "aperture"),
      pull: AutoMovieArchetypePart.ref("leaf", "pull"),
      push: AutoMovieArchetypePart.ref("leaf", "push"),
    },
    sites: {
      hinge: AutoMovieArchetypePart.ref("leaf", "hinge"),
      leaf: AutoMovieArchetypePart.ref("leaf", "leaf"),
      slide: AutoMovieArchetypePart.ref("leaf", "slide"),
      aperture: AutoMovieArchetypePart.ref("leaf", "aperture"),
      pull: AutoMovieArchetypePart.ref("leaf", "pull"),
      push: AutoMovieArchetypePart.ref("leaf", "push"),
      latch: AutoMovieArchetypePart.ref("leaf", "latch"),
      keyhole: AutoMovieArchetypePart.ref("leaf", "keyhole"),
      deadboltThumbturn: AutoMovieArchetypePart.ref("leaf", "deadboltThumbturn"),
      deadbolt: AutoMovieArchetypePart.ref("leaf", "deadbolt"),
      latchBolt: AutoMovieArchetypePart.ref("leaf", "latchBolt"),
      knockPanel: AutoMovieArchetypePart.ref("leaf", "knockPanel"),
    },
    totalKg: mass,
  });
}