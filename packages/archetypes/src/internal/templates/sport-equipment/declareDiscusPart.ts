import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { discusBodyForm } from "./discusBodyForm";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a discus as a turned disc with inlaid-plate drawing, octagonal steel rim, and grip/edge sites. */
export function declareDiscusPart(input: {
  readonly kind?: "men" | "women";
  readonly diameter?: M;
  readonly thickness?: M;
  readonly flat?: M;
  readonly rim?: M;
  readonly hook?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"disc" | "rim", string>>>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "men";
  const diameter = input.diameter ?? (kind === "men" ? 0.22 : 0.181);
  const thickness = input.thickness ?? (kind === "men" ? 0.045 : 0.038);
  const flat = AutoMovieArchetypeMeasure.product([0.5, input.flat ?? 0.0535]);
  const rim = input.rim ?? 0.0125;
  const hook = input.hook ?? 0.09;
  const massKg = input.massKg ?? (kind === "men" ? 2 : 1);
  const bar = AutoMovieArchetypeMeasure.product([0.5, rim]);
  const seat = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, diameter]),
    bar,
  );
  const middle = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const under = AutoMovieArchetypeMeasure.difference(middle, bar);
  const over = AutoMovieArchetypeMeasure.sum([middle, bar]);
  const colors = { disc: "#8a8d91", rim: "#c3c7cc", ...input.colors };
  const body = AutoMovieArchetypeTurned.solid({
    matter: {
      material: input.material ?? "composite",
      color: colors.disc,
      weight: { type: "allocated" },
    },
    stations: [
      { y: 0, radius: flat },
      { y: under, radius: seat },
      { y: over, radius: seat },
      { y: thickness, radius: flat },
    ],
    drawing: input.drawing ?? discusBodyForm({ flat, seat, thickness, under, over }),
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const rimBody = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "ring",
        profile: [{
          center: { x: seat, y: 0 },
          radii: { x: bar, y: bar },
          from: 22.5,
          to: 382.5,
          segments: 8,
          touch: "face",
        }],
      },
      material: "steel",
      color: colors.rim,
      weight: AutoMovieArchetypeMatter.weighed("steel").weight,
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const rimAt = AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []);
  const grip = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []),
    radius: AutoMovieArchetypeMeasure.product([0.5, diameter]),
    thickness,
  });
  const edge = AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.turns([0, over, seat], []),
    length: hook,
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      bodyMount: AutoMovieArchetypeLocalFrame.port(identity, "base"),
      rimMount: AutoMovieArchetypeLocalFrame.port(rimAt, "base"),
      grip: AutoMovieArchetypeLocalFrame.port(grip.frame, "support"),
      edge: AutoMovieArchetypeLocalFrame.port(edge.frame, "support"),
    },
    { grip, edge },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      disc: AutoMovieArchetypePart.use(body),
      rim: AutoMovieArchetypePart.use(rimBody),
    },
    joins: {
      disc: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bodyMount"), AutoMovieArchetypePart.ref("disc", "base")),
      rim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rimMount"), AutoMovieArchetypePart.ref("rim", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    totalKg: massKg,
  });
}
