import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";
import { AutoMovieArchetypePanelLeaf } from "../../../templates/architecture/AutoMovieArchetypePanelLeaf";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of a pivoting panel on an installation frame. */
export function declarePanelPivot(input: AutoMovieArchetypePanel.IPivotParams = {}): IAutoMoviePartAssembly {
  const openingWidth: M = input.openingWidth ?? 0.9;
  const openingHeight: M = input.openingHeight ?? 2.1;
  const thickness: M = input.thickness ?? 0.044;
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const passageSite = AutoMovieArchetypeContact.opening({
    width: openingWidth,
    height: openingHeight,
    frame: front,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const defaultFrame = AutoMovieArchetypePart.frame(
    {
      mount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "base"),
      jamb: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      passage: AutoMovieArchetypeLocalFrame.port(front, "both"),
      guide: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    { passage: passageSite },
  );
  const frameUse =
    input.frame === undefined
      ? AutoMovieArchetypePart.use(defaultFrame)
      : "part" in input.frame
        ? input.frame
        : AutoMovieArchetypePart.use(input.frame);
  const leafPart =
    input.leaf === undefined
      ? AutoMovieArchetypePanelLeaf.part({
          width: openingWidth,
          height: openingHeight,
          thickness,
          ...(input.hingeSide === undefined ? {} : { hingeSide: input.hingeSide }),
        })
      : input.leaf;
  const leafUse =
    "part" in leafPart ? leafPart : AutoMovieArchetypePart.use(leafPart);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: frameUse, leaf: leafUse },
    joins: {
      hinge: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("frame", "jamb"),
        AutoMovieArchetypePart.ref("leaf", "hinge"),
        input.range ?? [0, 110],
      ),
    },
    controls: { hinge: { joint: "hinge" } },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "mount"),
      passage: AutoMovieArchetypePart.ref("frame", "passage"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("frame", "passage"),
      push: AutoMovieArchetypePart.ref("leaf", "push"),
    },
  });
}
