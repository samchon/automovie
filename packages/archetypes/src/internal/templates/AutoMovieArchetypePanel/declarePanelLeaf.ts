import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private declaration of a panel leaf with hinge, guide, carrier and push declarations. */
export function declarePanelLeaf(input: AutoMovieArchetypePanel.ILeafParams = {}): IAutoMoviePartLeaf {
  const width: M = input.width ?? 0.9;
  const height: M = input.height ?? 2.1;
  const thickness: M = input.thickness ?? 0.044;
  const matter = {
    material: input.material ?? "wood",
    weight: input.weight ?? { type: "measured" as const, kg: 25 },
  };
  const block = AutoMovieArchetypeBlock.part({ matter, width, height, depth: thickness, ...(input.drawing === undefined ? {} : { drawing: input.drawing }) });
  const hingeX = input.hingeSide === "right" ? -1 : 1;
  const hingeOut: readonly [number, number, number] = hingeX > 0 ? [1, 0, 0] : [-1, 0, 0];
  const guideOut: readonly [number, number, number] = hingeX > 0 ? [-1, 0, 0] : [1, 0, 0];
  const hingeFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], hingeOut, [0, 0, 1]);
  const guideFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], guideOut, [0, 0, 1]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const back = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]);
  const push = AutoMovieArchetypeContact.point({
    frame: front,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const pushBack = AutoMovieArchetypeContact.point({
    frame: back,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "min" }),
  });
  return AutoMovieArchetypePart.leaf({
    element: block.element,
    ports: {
      ...block.ports,
      hinge: AutoMovieArchetypeLocalFrame.port(hingeFrame, "both"),
      guide: AutoMovieArchetypeLocalFrame.port(guideFrame, "both"),
      carrier: AutoMovieArchetypeLocalFrame.port(front, "both"),
      mounting: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    sites: { push, pushBack },
  });
}
