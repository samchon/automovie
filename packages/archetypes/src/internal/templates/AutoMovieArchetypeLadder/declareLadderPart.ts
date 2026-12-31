import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeLadder } from "../../../templates/architecture/AutoMovieArchetypeLadder";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Fixed or leaning ladder with side rails and numbered rung contacts. */
export function declareLadderPart(input: AutoMovieArchetypeLadder.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.41;
  const height: M = input.height ?? 2.4;
  const rungDiameter: M = input.rungDiameter ?? 0.03;
  const mass: M = input.mass ?? 8;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, rungDiameter]);
  const matter = { material: "aluminium", weight: { type: "allocated" as const, density: 2700 } };
  const rungs = AutoMovieArchetypeBlock.part({ matter, width, height, depth: rungDiameter });
  const rail = AutoMovieArchetypeBar.straight({ matter, length: height, radius });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const grip = AutoMovieArchetypeContact.grip({ length: width, radius, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "center" }) });
  const body = AutoMovieArchetypePart.leaf({
    element: rungs.element,
    ports: {
      ...rungs.ports,
      leftRail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      rightRail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
    },
    sites: {
      rung1: grip,
      rung2: grip,
      rung3: grip,
      rung4: grip,
      rung5: grip,
      rung6: grip,
      rung7: grip,
      rung8: grip,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(body),
      left: AutoMovieArchetypePart.use(rail),
      right: AutoMovieArchetypePart.use(rail),
    },
    joins: {
      leftRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "leftRail"), AutoMovieArchetypePart.ref("left", "base")),
      rightRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "rightRail"), AutoMovieArchetypePart.ref("right", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      leftRail: AutoMovieArchetypePart.ref("body", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("body", "rightRail"),
    },
    sites: {
      rung1: AutoMovieArchetypePart.ref("body", "rung1"),
      rung2: AutoMovieArchetypePart.ref("body", "rung2"),
      rung3: AutoMovieArchetypePart.ref("body", "rung3"),
      rung4: AutoMovieArchetypePart.ref("body", "rung4"),
      rung5: AutoMovieArchetypePart.ref("body", "rung5"),
      rung6: AutoMovieArchetypePart.ref("body", "rung6"),
      rung7: AutoMovieArchetypePart.ref("body", "rung7"),
      rung8: AutoMovieArchetypePart.ref("body", "rung8"),
    },
    totalKg: mass,
  });
}