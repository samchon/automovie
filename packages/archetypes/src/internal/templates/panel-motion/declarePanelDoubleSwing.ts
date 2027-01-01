import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";
import { AutoMovieArchetypePanelLeaf } from "../../../templates/architecture/AutoMovieArchetypePanelLeaf";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of a frameless double-swing panel pair. */
export function declarePanelDoubleSwing(input: AutoMovieArchetypePanel.IDoubleSwingParams = {}): IAutoMoviePartAssembly {
  const openingWidth: M = input.openingWidth ?? 1.2;
  const leafHeight: M = input.leafHeight ?? 1.2;
  const thickness: M = input.thickness ?? 0.036;
  const swing: M = input.swing ?? 90;
  const halfWidth: M = AutoMovieArchetypeMeasure.product([0.5, openingWidth]);
  const negativeSwing: M = AutoMovieArchetypeMeasure.product([-1, swing]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const passageSite = AutoMovieArchetypeContact.way({
    width: openingWidth,
    height: leafHeight,
    depth: thickness,
    frame: front,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const defaultFrame = AutoMovieArchetypePart.frame(
    {
      mount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "base"),
      leftJamb: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
      rightJamb: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      passage: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    { passage: passageSite },
  );
  const leftPart =
    input.leftLeaf === undefined
      ? AutoMovieArchetypePanelLeaf.part({ width: halfWidth, height: leafHeight, thickness, hingeSide: "left" })
      : input.leftLeaf;
  const rightPart =
    input.rightLeaf === undefined
      ? AutoMovieArchetypePanelLeaf.part({ width: halfWidth, height: leafHeight, thickness, hingeSide: "right" })
      : input.rightLeaf;
  const leftUse = "part" in leftPart ? leftPart : AutoMovieArchetypePart.use(leftPart);
  const rightUse = "part" in rightPart ? rightPart : AutoMovieArchetypePart.use(rightPart);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(defaultFrame), left: leftUse, right: rightUse },
    joins: {
      leftSwing: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("frame", "leftJamb"),
        AutoMovieArchetypePart.ref("left", "hinge"),
        [0, swing],
      ),
      rightSwing: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("frame", "rightJamb"),
        AutoMovieArchetypePart.ref("right", "hinge"),
        [negativeSwing, 0],
      ),
    },
    controls: {
      leftSwing: { joint: "leftSwing" },
      rightSwing: { joint: "rightSwing" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "mount"),
      passage: AutoMovieArchetypePart.ref("frame", "passage"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("frame", "passage"),
      leftPush: AutoMovieArchetypePart.ref("left", "push"),
      rightPush: AutoMovieArchetypePart.ref("right", "push"),
    },
  });
}
