import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeControl } from "../../../templates/architecture/AutoMovieArchetypeControl";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Lever or dial control with panel, shaft and knob. */
export function declareControlPart(input: AutoMovieArchetypeControl.IPartParams = {}): IAutoMoviePartAssembly {
  const height: M = input.height ?? 1.1;
  const rise: M = input.rise ?? 0.08;
  const radius: M = input.radius ?? 0.035;
  const head: M = input.head ?? 0.05;
  const proud: M = input.proud ?? 0.03;
  const mass: M = input.mass ?? 2;
  const panelMatter = { material: "plastic", weight: { type: "allocated" as const, density: 1200 } };
  const knobMatter = { material: "chrome", weight: { type: "allocated" as const, density: 7900 } };
  const panel = AutoMovieArchetypeBlock.part({ matter: panelMatter, width: 0.12, height, depth: proud });
  const knob = AutoMovieArchetypeTurned.solid({
    matter: knobMatter,
    stations: [
      { y: 0, radius: head },
      { y: rise, radius },
    ],
  });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const panelLeaf = AutoMovieArchetypePart.leaf({
    element: panel.element,
    ports: {
      ...panel.ports,
      shaft: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      knob: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      dial: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
    },
    sites: { knob: point, shaft: point, dial: point },
  });
  return AutoMovieArchetypePart.assemble({
    base: "panel",
    uses: {
      panel: AutoMovieArchetypePart.use(panelLeaf),
      knob: AutoMovieArchetypePart.use(knob),
    },
    joins: { knobOnPanel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "front"), AutoMovieArchetypePart.ref("knob", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("panel", "base"),
      knob: AutoMovieArchetypePart.ref("panel", "knob"),
      shaft: AutoMovieArchetypePart.ref("panel", "shaft"),
      dial: AutoMovieArchetypePart.ref("panel", "dial"),
    },
    sites: {
      knob: AutoMovieArchetypePart.ref("panel", "knob"),
      shaft: AutoMovieArchetypePart.ref("panel", "shaft"),
      dial: AutoMovieArchetypePart.ref("panel", "dial"),
    },
    totalKg: mass,
  });
}