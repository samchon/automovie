import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeBeerTap } from "../../../templates/architecture/AutoMovieArchetypeBeerTap";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Dual draught beer tap tower with two spouts and pulls. */
export function declareBeerTapPart(input: AutoMovieArchetypeBeerTap.IPartParams = {}): IAutoMoviePartAssembly {
  const plate: M = input.plate ?? 0.08;
  const bodyWidth: M = input.bodyWidth ?? 0.06;
  const studWidth: M = input.studWidth ?? 0.03;
  const headWidth: M = input.headWidth ?? 0.05;
  const mass: M = input.mass ?? 8;
  const matter = { material: "brass", weight: { type: "allocated" as const, density: 8500 } };
  const body = AutoMovieArchetypeBlock.part({ matter, width: bodyWidth, height: 0.2, depth: plate });
  const head = AutoMovieArchetypeBlock.part({ matter, width: headWidth, height: 0.04, depth: 0.07 });
  const tap = AutoMovieArchetypeBlock.part({ matter, width: studWidth, height: 0.06, depth: 0.04, by: "right" });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const leftFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const rightFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const leftMouth = AutoMovieArchetypeContact.mouth({
    radius: studWidth,
    frame: leftFrame,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const rightMouth = AutoMovieArchetypeContact.mouth({
    radius: studWidth,
    frame: rightFrame,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const leftTapSite = AutoMovieArchetypeContact.point({ frame: leftFrame });
  const rightTapSite = AutoMovieArchetypeContact.point({ frame: rightFrame });
  const surface = AutoMovieArchetypePart.leaf({
    element: body.element,
    ports: {
      ...body.ports,
      plate: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]), "both"),
      leftTap: AutoMovieArchetypeLocalFrame.port(leftFrame, "both"),
      rightTap: AutoMovieArchetypeLocalFrame.port(rightFrame, "both"),
    },
    sites: {
      leftMouth,
      rightMouth,
      leftTap: leftTapSite,
      rightTap: rightTapSite,
      leftPull: point,
      rightPull: point,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(surface),
      head: AutoMovieArchetypePart.use(head),
      left: AutoMovieArchetypePart.use(tap),
      right: AutoMovieArchetypePart.use(tap),
    },
    joins: {
      headOnBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("head", "base")),
      leftOnHead: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("head", "left"), AutoMovieArchetypePart.ref("left", "base")),
      rightOnHead: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("head", "right"), AutoMovieArchetypePart.ref("right", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      plate: AutoMovieArchetypePart.ref("body", "plate"),
      leftTap: AutoMovieArchetypePart.ref("body", "leftTap"),
      rightTap: AutoMovieArchetypePart.ref("body", "rightTap"),
    },
    sites: {
      leftMouth: AutoMovieArchetypePart.ref("body", "leftMouth"),
      rightMouth: AutoMovieArchetypePart.ref("body", "rightMouth"),
      leftTap: AutoMovieArchetypePart.ref("body", "leftTap"),
      rightTap: AutoMovieArchetypePart.ref("body", "rightTap"),
      leftPull: AutoMovieArchetypePart.ref("body", "leftPull"),
      rightPull: AutoMovieArchetypePart.ref("body", "rightPull"),
    },
    totalKg: mass,
  });
}