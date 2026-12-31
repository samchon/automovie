import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import type { AutoMovieArchetypeHandhold } from "../../../templates/architecture/AutoMovieArchetypeHandhold";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Pole or strap handhold with grip, rail and swing contacts. */
export function declareHandholdPart(input: AutoMovieArchetypeHandhold.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 0.6;
  const height: M = input.height ?? 0.4;
  const diameter: M = input.diameter ?? 0.03;
  const run: M = input.run ?? 0.5;
  const tape: M = input.tape ?? 0.02;
  const mass: M = input.mass ?? 2;
  const matter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const halfLength: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const source = input.kind === "strap"
    ? AutoMovieArchetypePlate.part({ matter, outline: AutoMovieArchetypeOutline.rectangle({ width: length, height: height }), thickness: tape, by: "back" })
    : AutoMovieArchetypeBar.straight({ matter, length, radius, grips: { pole: { at: halfLength, length }, rail: { at: halfLength, length } } });
  const grip = AutoMovieArchetypeContact.grip({
    length,
    radius,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "center" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: source.element,
    ports: {
      ...source.ports,
      pole: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      rail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 1, 0], [0, 1, 0], [1, 0, 0]), "both"),
      strap: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      swing: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, run, 0], [0, 1, 0], [1, 0, 0]), "both"),
    },
    sites: {
      pole: source.sites?.pole ?? grip,
      rail: source.sites?.rail ?? grip,
      strap: grip,
      swing: grip,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      pole: AutoMovieArchetypePart.ref("body", "pole"),
      rail: AutoMovieArchetypePart.ref("body", "rail"),
      strap: AutoMovieArchetypePart.ref("body", "strap"),
      swing: AutoMovieArchetypePart.ref("body", "swing"),
    },
    sites: {
      pole: AutoMovieArchetypePart.ref("body", "pole"),
      rail: AutoMovieArchetypePart.ref("body", "rail"),
      strap: AutoMovieArchetypePart.ref("body", "strap"),
      swing: AutoMovieArchetypePart.ref("body", "swing"),
    },
    totalKg: mass,
  });
}