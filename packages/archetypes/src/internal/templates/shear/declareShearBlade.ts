import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeShear } from "../../../templates/props/tool/AutoMovieArchetypeShear";

/** One flat shear blade toward +Z with its shank toward -Z. */
export function declareShearBlade(params: AutoMovieArchetypeShear.IBladeParams): IAutoMoviePartAssembly {
  const kg = params.kg;
  const matter = {
    material: params.matter ?? "steel",
    weight: kg !== undefined
      ? { type: "measured" as const, kg }
      : { type: "density" as const, kgPerM3: 7850 },
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const blade: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter,
      shape: { type: "box", width: params.bladeWidth, height: params.thickness, depth: params.bladeLength },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const sign = params.handedness === "left" ? -1 : 1;
  const pivotY = AutoMovieArchetypeMeasure.product([
    params.pivotSide === "top" ? -0.5 : 0.5,
    params.thickness,
  ]);
  const bladeCenterZ =
    params.overlap === undefined
      ? AutoMovieArchetypeMeasure.product([0.5, params.bladeLength])
      : AutoMovieArchetypeMeasure.difference(
          AutoMovieArchetypeMeasure.product([0.5, params.bladeLength]),
          AutoMovieArchetypeMeasure.product([0.5, params.overlap]),
        );
  const shank: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
    matter,
    from: [0, pivotY, 0],
    to: [AutoMovieArchetypeMeasure.product([sign, params.handleOffset]), pivotY, AutoMovieArchetypeMeasure.product([-1, params.shankLength])],
    radius: AutoMovieArchetypeMeasure.product([0.25, params.bladeWidth]),
  });
  const endpoint = AutoMovieArchetypeLocalFrame.turns(
    [AutoMovieArchetypeMeasure.product([sign, params.handleOffset]), pivotY, AutoMovieArchetypeMeasure.product([-1, params.shankLength])],
    [],
  );
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, pivotY, bladeCenterZ], []), accepts: "support" },
    shankMount: { frame: identity, accepts: "support" },
    handleMount: { frame: endpoint, accepts: "both" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    cutEdge: AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.sum([pivotY, AutoMovieArchetypeMeasure.product([0.5, params.thickness])]), bladeCenterZ],
        [0, 1, 0],
        [0, 0, 1],
      ),
      length: params.bladeLength,
    }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns(
        [
          0,
          pivotY,
          params.overlap === undefined
            ? params.bladeLength
            : AutoMovieArchetypeMeasure.difference(params.bladeLength, AutoMovieArchetypeMeasure.product([0.5, params.overlap])),
        ],
        [],
      ),
    }),
  };
  const root = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: AutoMovieArchetypePart.use(blade),
      shank: AutoMovieArchetypePart.use(shank),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      shank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shankMount"), AutoMovieArchetypePart.ref("shank", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      handleMount: AutoMovieArchetypePart.ref("root", "handleMount"),
    },
    sites: {
      cutEdge: AutoMovieArchetypePart.ref("root", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
  });
}
