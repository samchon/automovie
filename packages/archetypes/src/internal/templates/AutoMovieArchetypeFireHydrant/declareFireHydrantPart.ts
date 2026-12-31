import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFireHydrant } from "../../../templates/architecture/AutoMovieArchetypeFireHydrant";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Fire hydrant body, bonnet nut and three outlets. */
export function declareFireHydrantPart(input: AutoMovieArchetypeFireHydrant.IPartParams = {}): IAutoMoviePartAssembly {
  const diameter: M = input.diameter ?? 0.18;
  const height: M = input.height ?? 0.75;
  const hoseBore: M = input.hoseBore ?? 0.065;
  const pumperBore: M = input.pumperBore ?? 0.1;
  const nut: M = input.nut ?? 0.08;
  const nutHeight: M = input.nutHeight ?? 0.05;
  const mass: M = input.mass ?? 70;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const nutRadius: M = AutoMovieArchetypeMeasure.product([0.5, nut]);
  const matter = { material: "castIron", weight: { type: "allocated" as const, density: 7200 } };
  const body = AutoMovieArchetypeTurned.solid({
    matter,
    stations: [
      { y: 0, radius },
      { y: height, radius },
    ],
  });
  const bonnet = AutoMovieArchetypeTurned.solid({
    matter,
    stations: [
      { y: 0, radius: nutRadius },
      { y: nutHeight, radius: nutRadius },
    ],
  });
  const leftMouth = AutoMovieArchetypeContact.mouth({
    radius: hoseBore,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const rightMouth = AutoMovieArchetypeContact.mouth({
    radius: hoseBore,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const pumperMouth = AutoMovieArchetypeContact.mouth({
    radius: pumperBore,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "max" }),
  });
  const nutSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: body.element,
    ports: {
      ...body.ports,
      leftHoseMouth: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      rightHoseMouth: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
      pumper: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      nut: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
    },
    sites: {
      leftHoseMouth: leftMouth,
      rightHoseMouth: rightMouth,
      pumper: pumperMouth,
      nut: nutSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(surface),
      bonnet: AutoMovieArchetypePart.use(bonnet),
    },
    joins: { bonnetOnBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("bonnet", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      leftHoseMouth: AutoMovieArchetypePart.ref("body", "leftHoseMouth"),
      rightHoseMouth: AutoMovieArchetypePart.ref("body", "rightHoseMouth"),
      pumper: AutoMovieArchetypePart.ref("body", "pumper"),
      nut: AutoMovieArchetypePart.ref("body", "nut"),
    },
    sites: {
      leftHoseMouth: AutoMovieArchetypePart.ref("body", "leftHoseMouth"),
      rightHoseMouth: AutoMovieArchetypePart.ref("body", "rightHoseMouth"),
      pumper: AutoMovieArchetypePart.ref("body", "pumper"),
      nut: AutoMovieArchetypePart.ref("body", "nut"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}