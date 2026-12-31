import type { IAutoMovieModelDeclaration, IAutoMovieModelYieldSqueeze, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a landing mat as foam blocks with an optional yielding surface and front pads. */
export function declareLandingMatPart(input: {
  readonly kind?: "highJump" | "poleVault"; readonly length?: M; readonly width?: M; readonly height?: M;
  readonly padLength?: M; readonly boxGap?: M; readonly massKg?: M; readonly frontPads?: boolean;
  readonly foam?: Omit<IAutoMovieModelYieldSqueeze, "type">; readonly color?: string;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "highJump";
  const stock = kind === "poleVault" ? { length: 5, width: 4, height: 0.8 } : { length: 5, width: 3, height: 0.7 };
  const length = input.length ?? stock.length;
  const width = input.width ?? stock.width;
  const height = input.height ?? stock.height;
  const padLength = input.padLength ?? 1;
  const boxGap = input.boxGap ?? 0.3;
  const massKg = input.massKg ?? 450;
  const frontPads = input.frontPads === true;
  const color = input.color ?? "#2f5d9e";
  const bedZ = frontPads ? AutoMovieArchetypeMeasure.product([0.5, padLength]) : 0;
  const yields = input.foam === undefined ? undefined : ({ type: "squeeze" as const, ...input.foam });
  const box = (leafWidth: M, leafDepth: M, x: M, z: M, name: string) => {
    const leaf = AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: leafWidth, height, depth: leafDepth }, material: "composite", color, weight: { type: "allocated" } },
      ports: { base: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, height]), 0], []), accepts: "base" } },
      ...(yields === undefined ? {} : { yields }),
    });
    return { leaf, at: AutoMovieArchetypeLocalFrame.turns([x, 0, z], []), name };
  };
  const leaves = [box(width, length, 0, bedZ, "bed")];
  if (frontPads) {
    const padWidth = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, boxGap)]);
    const padX = AutoMovieArchetypeMeasure.product([0.25, AutoMovieArchetypeMeasure.sum([width, boxGap])]);
    const padZ = AutoMovieArchetypeMeasure.product([-0.5, length]);
    leaves.push(box(padWidth, padLength, padX, padZ, "leftPad"), box(padWidth, padLength, AutoMovieArchetypeMeasure.difference(0, padX), padZ, "rightPad"));
  }
  const top = AutoMovieArchetypeContact.of({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, bedZ], []), shape: { type: "top", width, depth: length } });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
    top: { frame: top.frame, accepts: "support" },
  };
  for (const item of leaves) ports[`${item.name}Mount`] = { frame: item.at, accepts: "base" };
  const frame = AutoMovieArchetypePart.frame(ports, { top });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = { frame: AutoMovieArchetypePart.use(frame) };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  for (const item of leaves) {
    uses[item.name] = AutoMovieArchetypePart.use(item.leaf);
    joins[item.name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${item.name}Mount`), AutoMovieArchetypePart.ref(item.name, "base"));
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame", uses, joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), top: AutoMovieArchetypePart.ref("frame", "top") },
    sites: { top: AutoMovieArchetypePart.ref("frame", "top") },
    totalKg: massKg,
  });
}



