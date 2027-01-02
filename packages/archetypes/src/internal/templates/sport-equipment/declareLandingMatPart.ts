import type { IAutoMovieModelDeclaration, IAutoMovieModelYieldSqueeze, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const FOAM_BLOCK = AutoMovieArchetypeFinish.edged({
  along: "y",
  unit: "y",
  corner: 0.05,
  stations: [
    [0, 0.03], [0.02, 0.006], [0.05, 0], [0.47, 0],
    [0.48, 0.012], [0.49, 0], [0.95, 0], [0.98, 0.006], [1, 0.03],
  ],
});

/** Declare a foam landing mat lying on y = 0 with optional front pads straddling a vault box. */
export function declareLandingMatPart(input: {
  readonly kind?: "highJump" | "poleVault";
  readonly length?: M;
  readonly width?: M;
  readonly height?: M;
  readonly padLength?: M;
  readonly boxGap?: M;
  readonly massKg?: M;
  readonly frontPads?: boolean;
  readonly foam?: Omit<IAutoMovieModelYieldSqueeze, "type">;
  readonly color?: string;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "highJump";
  const ref = kind === "poleVault"
    ? { length: 5, width: 5, height: 0.8 }
    : { length: 3, width: 5, height: 0.7 };
  const length = input.length ?? ref.length;
  const width = input.width ?? ref.width;
  const height = input.height ?? ref.height;
  const padLength = input.padLength ?? 1;
  const boxGap = input.boxGap ?? 0.65;
  const massKg = input.massKg ?? 450;
  const frontPads = input.frontPads === true;
  const color = input.color ?? "#3a6ea5";

  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const bedZ: M = frontPads ? AutoMovieArchetypeMeasure.product([0.5, padLength]) : 0;
  const yields = input.foam === undefined ? undefined : ({ type: "squeeze", ...input.foam } as const);
  const drawing = yields === undefined ? FOAM_BLOCK : undefined;
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const mkBlock = (w: M, h: M, d: M): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width: w, height: h, depth: d }, material: "composite", color, weight: { type: "allocated" } },
    ports: { base: { frame: identity, accepts: "both" } },
    ...(drawing === undefined ? {} : { drawing }),
    ...(yields === undefined ? {} : { yields }),
  });

  const framePorts: Record<string, import("@automovie/interface").IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bedMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, halfH, bedZ], []), accepts: "support" },
  };
  const uses: Record<string, import("@automovie/interface").IAutoMoviePartUse> = {
    bed: AutoMovieArchetypePart.use(mkBlock(width, height, length)),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    bed: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bedMount"), AutoMovieArchetypePart.ref("bed", "base")),
  };
  if (frontPads) {
    const padWidth = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, boxGap)]);
    const padX = AutoMovieArchetypeMeasure.product([0.25, AutoMovieArchetypeMeasure.sum([width, boxGap])]);
    const padZ = AutoMovieArchetypeMeasure.product([-0.5, length]);
    framePorts.leftPadMount = { frame: AutoMovieArchetypeLocalFrame.turns([padX, halfH, padZ], []), accepts: "support" };
    framePorts.rightPadMount = { frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, padX]), halfH, padZ], []), accepts: "support" };
    uses.leftPad = AutoMovieArchetypePart.use(mkBlock(padWidth, height, padLength));
    uses.rightPad = AutoMovieArchetypePart.use(mkBlock(padWidth, height, padLength));
    joins.leftPad = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "leftPadMount"), AutoMovieArchetypePart.ref("leftPad", "base"));
    joins.rightPad = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rightPadMount"), AutoMovieArchetypePart.ref("rightPad", "base"));
  }
  const topSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([0, height, bedZ], []),
    width, depth: length,
  });
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { top: topSite }));

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: { top: AutoMovieArchetypePart.ref("frame", "top") },
    totalKg: massKg,
  });
}
