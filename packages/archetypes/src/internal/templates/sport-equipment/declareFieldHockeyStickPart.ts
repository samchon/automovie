import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a field hockey stick as a tapered shaft and bent head bar. */
export function declareFieldHockeyStickPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly toeLength?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly handleDiameter?: M;
  readonly gripLength?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"grip" | "stick", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.05;
  const width = input.width ?? 0.046;
  const head = input.head ?? 0.15;
  const toeLength = input.toeLength ?? 0.1;
  const handleDiameter = input.handleDiameter ?? 0.03;
  const gripLength = input.gripLength ?? 0.3;
  const massKg = input.massKg ?? 0.5;
  const colors = { grip: "#1d1d1d", stick: "#2b5797", ...input.colors };
  const gripR = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const shaftR = AutoMovieArchetypeMeasure.product([0.5, width]);
  const shaft = AutoMovieArchetypeBar.between({ matter: { material: "composite", color: colors.stick, weight: { type: "allocated" } }, from: [0, shaftR, 0], to: [0, length, 0], radius: { from: shaftR, to: gripR } });
  const headBar = AutoMovieArchetypeBar.between({ matter: { material: "composite", color: colors.stick, weight: { type: "allocated" } }, from: [0, shaftR, 0], to: [AutoMovieArchetypeMeasure.difference(0, toeLength), shaftR, 0], radius: shaftR });
  const handle = AutoMovieArchetypeBar.straight({ matter: { material: "fabric", color: colors.grip, weight: { type: "allocated" } }, length: gripLength, radius: gripR });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const handleAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(length, gripLength), 0], []);
  const grip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([length, head])]), 0], [0, 0, 1], [0, 1, 0]), length: AutoMovieArchetypeMeasure.difference(length, head), radius: gripR });
  const blade = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, toeLength]), shaftR, 0], [0, 0, 1], [-1, 0, 0]), width: toeLength, depth: width });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, handleMount: { frame: handleAt, accepts: "base" },
    grip: { frame: grip.frame, accepts: "support" }, blade: { frame: blade.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip, blade });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), shaft: AutoMovieArchetypePart.use(shaft), head: AutoMovieArchetypePart.use(headBar), handle: AutoMovieArchetypePart.use(handle) },
    joins: {
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("shaft", "base")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("head", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), grip: AutoMovieArchetypePart.ref("frame", "grip"), blade: AutoMovieArchetypePart.ref("frame", "blade") },
    sites: { grip: AutoMovieArchetypePart.ref("frame", "grip"), blade: AutoMovieArchetypePart.ref("frame", "blade") },
    totalKg: massKg,
  });
}
