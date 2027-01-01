import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";
import { AutoMovieArchetypePanelLeaf } from "../../../templates/architecture/AutoMovieArchetypePanelLeaf";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of a sliding panel on a fixed rail. */
export function declarePanelSlide(input: AutoMovieArchetypePanel.ISlideParams = {}): IAutoMoviePartAssembly {
  const openingWidth: M = input.openingWidth ?? 1.0;
  const openingHeight: M = input.openingHeight ?? 2.1;
  const thickness: M = input.thickness ?? 0.044;
  const travel: M = input.travel ?? openingWidth;
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const railFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const passageSite = AutoMovieArchetypeContact.opening({
    width: openingWidth,
    height: openingHeight,
    frame: front,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const defaultFrame = AutoMovieArchetypePart.frame(
    {
      mount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "base"),
      rail: AutoMovieArchetypeLocalFrame.port(railFrame, "both"),
      passage: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    { passage: passageSite },
  );
  const leafPart =
    input.leaf === undefined
      ? AutoMovieArchetypePanelLeaf.part({
          width: openingWidth,
          height: openingHeight,
          thickness,
          ...(input.material === undefined ? {} : { material: input.material }),
        })
      : input.leaf;
  const leafUse = "part" in leafPart ? leafPart : AutoMovieArchetypePart.use(leafPart);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(defaultFrame), leaf: leafUse },
    joins: {
      slide: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("frame", "rail"),
        AutoMovieArchetypePart.ref("leaf", "carrier"),
        [0, travel],
      ),
    },
    controls: { slide: { joint: "slide" } },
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
