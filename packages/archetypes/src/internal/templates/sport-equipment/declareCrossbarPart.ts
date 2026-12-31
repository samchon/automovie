import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a crossbar lying along X with its bar site at the origin. */
export function declareCrossbarPart(input: {
  readonly kind?: "highJump" | "poleVault";
  readonly length?: M;
  readonly diameter?: M;
  readonly barKg?: M;
  readonly colors?: Readonly<Partial<Record<"bar", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? (input.kind === "poleVault" ? 4.5 : 4);
  const diameter = input.diameter ?? 0.03;
  const barKg = input.barKg ?? (input.kind === "poleVault" ? 1.8 : 2);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const bar = AutoMovieArchetypeBar.between({
    matter: { material: "composite", color: input.colors?.bar ?? "#e8c547", weight: { type: "measured", kg: barKg } },
    from: [AutoMovieArchetypeMeasure.product([-0.5, length]), 0, 0],
    to: [AutoMovieArchetypeMeasure.product([0.5, length]), 0, 0],
    radius,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]) });
  const frame = AutoMovieArchetypePart.frame(
    { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, bar: { frame: site.frame, accepts: "support" } },
    { bar: site },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), bar: AutoMovieArchetypePart.use(bar) },
    joins: { bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("bar", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), bar: AutoMovieArchetypePart.ref("frame", "bar") },
    sites: { bar: AutoMovieArchetypePart.ref("frame", "bar") },
  });
}
