import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeGardenTool } from "../../../templates/props/tool/AutoMovieArchetypeGardenTool";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A young plant standing in its root ball with stem grip, soil top site and authored whorls. */
export function buildRootedShoot(
  soil: Readonly<Record<"floor" | "top" | "bottomRadius" | "topRadius", M>>,
  size: Readonly<Record<"stemHeight" | "stemDiameter" | "leafLength" | "leafWidth", M>>,
  form: AutoMovieArchetypeGardenTool.ISeedlingPlugForm,
  colors: { readonly soil: string; readonly stem: string; readonly leaf: string },
  allocated: boolean,
): {
  readonly leaves: Readonly<Record<string, { readonly leaf: IAutoMoviePartLeaf; readonly mount: IAutoMoviePartPort["frame"] }>>;
  readonly sites: Readonly<Record<string, AutoMovieArchetypeContact.Site>>;
} {
  const { stemHeight, stemDiameter } = size;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, stemDiameter]);
  const held: M = AutoMovieArchetypeMeasure.product([form.hold, stemHeight]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const soilBase = AutoMovieArchetypeMatter.weighed("foam");
  const soilMatter = {
    ...soilBase,
    color: colors.soil,
    weight: allocated ? { type: "allocated" as const, density: 1000 } : { type: "density" as const, kgPerM3: 1000 },
  };
  const stemMatter = {
    ...soilBase,
    color: colors.stem,
    weight: allocated ? { type: "allocated" as const, density: 900 } : { type: "density" as const, kgPerM3: 900 },
  };
  const leafMatter = {
    ...soilBase,
    color: colors.leaf,
    weight: allocated ? { type: "allocated" as const, density: 900 } : { type: "density" as const, kgPerM3: 900 },
  };
  const leaves: Record<string, { readonly leaf: IAutoMoviePartLeaf; readonly mount: IAutoMoviePartPort["frame"] }> = {
    rootball: {
      leaf: AutoMovieArchetypeTurned.solid({
        matter: soilMatter,
        stations: [
          { y: soil.floor, radius: soil.bottomRadius },
          { y: soil.top, radius: soil.topRadius },
        ],
      }),
      mount: identity,
    },
    stem: {
      leaf: AutoMovieArchetypeBar.straight({ matter: stemMatter, length: stemHeight, radius }),
      mount: AutoMovieArchetypeLocalFrame.turns([0, soil.top, 0], []),
    },
  };
  let leafIndex = 0;
  for (const whorl of form.whorls) {
    const length: M = AutoMovieArchetypeMeasure.product([whorl.size, size.leafLength]);
    const width: M = AutoMovieArchetypeMeasure.product([whorl.size, size.leafWidth]);
    const thickness: M = AutoMovieArchetypeMeasure.product([form.leafThickness, width]);
    const foot: M = AutoMovieArchetypeMeasure.sum([soil.top, AutoMovieArchetypeMeasure.product([whorl.up, stemHeight])]);
    const baseOffset: M = AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.product([-0.5, length]),
      radius,
    );
    const knot = (along: number, across: M): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
      point: [
        AutoMovieArchetypeMeasure.product([across, width]),
        AutoMovieArchetypeMeasure.product([along - 0.5, length]),
      ],
      corner: true,
    });
    const outline = [
      ...form.leaf.map(({ along, across }) => knot(along, across)),
      knot(1, 0),
      ...[...form.leaf].reverse().map(({ along, across }) => knot(along, -across)),
    ];
    const leafShape = AutoMovieArchetypePart.leaf({
      element: {
        ...leafMatter,
        shape: { type: "box", width, height: thickness, depth: length },
      },
      ports: {
        base: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns([0, 0, baseOffset], []),
          "both",
        ),
      },
      drawing: AutoMovieArchetypeSketch.loft<string>([
        AutoMovieArchetypeSketch.section<string>(AutoMovieArchetypeMeasure.product([-0.5, thickness]), outline),
        AutoMovieArchetypeSketch.section<string>(AutoMovieArchetypeMeasure.product([0.5, thickness]), outline),
      ]),
    });
    const count = whorl.count;
    for (let i = 0; i < count; ++i) {
      const bearing: number = whorl.turn + (360 / count) * i;
      const mount = AutoMovieArchetypeLocalFrame.turns(
        [0, foot, 0],
        [
          { axis: "y", degrees: bearing },
          { axis: "x", degrees: AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.atan(form.leafRise)]) },
        ],
      );
      leaves[`leaf${leafIndex}`] = { leaf: leafShape, mount };
      leafIndex += 1;
    }
  }
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    stem: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.sum([soil.top, AutoMovieArchetypeMeasure.product([0.5, held])]), 0],
        [0, 0, -1],
        [0, 1, 0],
      ),
      length: held,
      radius,
    }),
    rootball: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([0, soil.top, 0], []),
      radius: soil.topRadius,
    }),
  };
  return { leaves, sites };
}
