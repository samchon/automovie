import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShear } from "../../../templates/props/tool/AutoMovieArchetypeShear";

/** A level finger ring behind the origin, open along Y. */
export function declareShearRingHandle(params: AutoMovieArchetypeShear.IRingHandleParams): IAutoMoviePartAssembly {
  const kg = params.kg;
  const matter = {
    material: params.matter ?? "steel",
    weight: kg !== undefined
      ? { type: "measured" as const, kg }
      : { type: "density" as const, kgPerM3: 7850 },
  };
  const outer = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([params.ringBore, AutoMovieArchetypeMeasure.product([2, params.rimWidth])])]);
  const centerZ = AutoMovieArchetypeMeasure.product([-1, outer]);
  const tubeRadius =
    params.rimHeight === undefined
      ? AutoMovieArchetypeMeasure.product([0.5, params.rimWidth])
      : AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.least([params.rimWidth, params.rimHeight])]);
  const ring: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.torus({
    matter,
    radius: outer,
    tube: tubeRadius,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = {
    ...AutoMovieArchetypeContact.handle({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, centerZ], []),
      length: params.ringBore,
      radius: params.rimWidth,
      ...(params.holds === undefined ? {} : { holds: params.holds }),
      ...(params.gripMatter === undefined ? {} : { material: params.gripMatter }),
    }),
    ...(params.rimHeight === undefined ? {} : { height: params.rimHeight }),
  };
  const root = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    ringMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, centerZ], []), accepts: "support" },
    grip: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, centerZ], []), accepts: "both" },
  }, { grip });
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      ring: AutoMovieArchetypePart.use(ring),
    },
    joins: {
      ring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "ringMount"), AutoMovieArchetypePart.ref("ring", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: { grip: AutoMovieArchetypePart.ref("root", "grip") },
  });
}
