import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a cricket bat as a flat plate blade and a round handle. */
export function declareCricketBatPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly handleDiameter?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"blade" | "handle", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.9652;
  const width = input.width ?? 0.108;
  const depth = input.depth ?? 0.035;
  const head = input.head ?? AutoMovieArchetypeMeasure.product([0.48, length]);
  const handleDiameter = input.handleDiameter ?? 0.035;
  const massKg = input.massKg ?? 1.1;
  const colors = { blade: "#e8d3a1", handle: "#1d1d1d", ...input.colors };
  const handleLength = AutoMovieArchetypeMeasure.difference(length, head);
  const grip = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const blade = AutoMovieArchetypePlate.part({
    matter: { material: "wood", color: colors.blade, weight: { type: "allocated" } },
    outline: AutoMovieArchetypeOutline.rectangle({ width, height: head }),
    thickness: depth,
  });
  const handle = AutoMovieArchetypeBar.straight({
    matter: { material: "wood", color: colors.handle, weight: { type: "allocated" } },
    length: handleLength,
    radius: grip,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const bladeMount = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, head]), AutoMovieArchetypeMeasure.product([-0.5, depth])], []);
  const handleMount = AutoMovieArchetypeLocalFrame.turns([0, head, 0], []);
  const bladeSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, head]), AutoMovieArchetypeMeasure.product([0.5, depth])], [0, 0, 1], [1, 0, 0]),
    width,
    depth: head,
  });
  const gripSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([length, head])]), 0], [0, 0, 1], [0, 1, 0]),
    length: handleLength,
    radius: grip,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: { frame: bladeMount, accepts: "base" },
    handleMount: { frame: handleMount, accepts: "base" },
    blade: { frame: bladeSite.frame, accepts: "support" },
    grip: { frame: gripSite.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { blade: bladeSite, grip: gripSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), blade: AutoMovieArchetypePart.use(blade), handle: AutoMovieArchetypePart.use(handle) },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), blade: AutoMovieArchetypePart.ref("frame", "blade"), grip: AutoMovieArchetypePart.ref("frame", "grip") },
    sites: { blade: AutoMovieArchetypePart.ref("frame", "blade"), grip: AutoMovieArchetypePart.ref("frame", "grip") },
    totalKg: massKg,
  });
}

