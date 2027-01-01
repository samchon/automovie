import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";

type M = IAutoMovieModelDeclaration.IExpression<string>;
const SIDES = [-1, 1] as const;

/** Declare an ice hockey stick with curved blade bar, leaning shaft and 8-vertex convex moulded heel. */
export function declareIceHockeyStickPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly reach?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly bladeThickness?: M;
  readonly curve?: M;
  readonly lie?: M;
  readonly neck?: M;
  readonly massKg?: M;
  readonly hand?: "left" | "right";
  readonly colors?: Readonly<Partial<Record<"blade" | "shaft", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.63;
  const head = input.head ?? 0.063;
  const reach = input.reach ?? 0.32;
  const width = input.width ?? 0.03;
  const depth = input.depth ?? 0.025;
  const bladeThickness = input.bladeThickness ?? 0.015;
  const curve = input.curve ?? 0.03;
  const lie = input.lie ?? 135;
  const neck = input.neck ?? 0.08;
  const massKg = input.massKg ?? 0.4;
  const toe: 1 | -1 = input.hand === "right" ? -1 : 1;
  const colors = { blade: "#1d1d1d", shaft: "#d8d8d8", ...input.colors };

  const lean = AutoMovieArchetypeMeasure.product([toe, AutoMovieArchetypeMeasure.difference(lie, 90)]);
  const cosLean = AutoMovieArchetypeMeasure.cos(lean);
  const sinLean = AutoMovieArchetypeMeasure.sin(lean);
  const half = AutoMovieArchetypeMeasure.product([0.5, head]);
  const thin = AutoMovieArchetypeMeasure.product([0.5, bladeThickness]);
  const shaftLen = AutoMovieArchetypeMeasure.difference(length, neck);
  const middle = AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, shaftLen])]);
  const edge = AutoMovieArchetypeMeasure.product([0.5, width]);

  const neckEnd = {
    x: AutoMovieArchetypeMeasure.product([neck, cosLean]),
    y: AutoMovieArchetypeMeasure.product([neck, sinLean]),
  };
  const gripPt = {
    x: AutoMovieArchetypeMeasure.product([middle, cosLean]),
    y: AutoMovieArchetypeMeasure.product([middle, sinLean]),
  };
  const side = {
    x: AutoMovieArchetypeMeasure.product([edge, cosLean]),
    y: AutoMovieArchetypeMeasure.product([edge, sinLean]),
  };

  const stick = { material: "composite", weight: { type: "allocated" as const } };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const blade = AutoMovieArchetypePart.leaf({
    element: {
      ...stick,
      color: colors.blade,
      shape: { type: "bar", length: reach, bend: curve, width: head, depth: bladeThickness },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const shaft = AutoMovieArchetypePart.leaf({
    element: {
      ...stick,
      color: colors.shaft,
      shape: { type: "box", width, height: shaftLen, depth },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns(
          [0, AutoMovieArchetypeMeasure.product([-1, middle]), 0],
          [{ axis: "z", degrees: AutoMovieArchetypeMeasure.difference(0, lean) }],
        ),
        "both",
      ),
    },
    drawing: SPORT_DRAWINGS.iceHockeyShaft,
  });
  const heel = AutoMovieArchetypePart.leaf({
    element: {
      ...stick,
      color: colors.blade,
      shape: {
        type: "convex",
        points: SIDES.flatMap((across) =>
          SIDES.flatMap((front) => [
            ...[0, toe].map((inside) => ({
              x: AutoMovieArchetypeMeasure.product([inside, bladeThickness]),
              y: AutoMovieArchetypeMeasure.sum([half, AutoMovieArchetypeMeasure.product([across, half])]),
              z: AutoMovieArchetypeMeasure.product([front, thin]),
            })),
            {
              x: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([across, side.x]), neckEnd.y),
              y: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([across, side.y]), neckEnd.x]),
              z: AutoMovieArchetypeMeasure.product([0.5 * front, depth]),
            },
          ]),
        ),
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const gripSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [AutoMovieArchetypeMeasure.product([-1, gripPt.y]), gripPt.x, 0],
      [{ axis: "z", degrees: AutoMovieArchetypeMeasure.sum([90, lean]) }, { axis: "x", degrees: 90 }],
    ),
    shape: { type: "handle", length: shaftLen, radius: AutoMovieArchetypeMeasure.product([0.5, depth]) },
  });
  const bladeSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [
        AutoMovieArchetypeMeasure.product([0.5 * toe, reach]),
        half,
        AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.25, curve]), thin]),
      ],
      [{ axis: "z", degrees: toe > 0 ? 0 : 180 }, { axis: "x", degrees: 90 }],
    ),
    shape: { type: "pad", width: reach, depth: head },
  });

  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    bladeMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, half, 0], [Math.SQRT1_2, toe === 1 ? Math.SQRT1_2 : -Math.SQRT1_2, 0, 0]),
      "support",
    ),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    blade: AutoMovieArchetypeLocalFrame.port(bladeSite.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip: gripSite, blade: bladeSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      blade: AutoMovieArchetypePart.use(blade),
      shaft: AutoMovieArchetypePart.use(shaft),
      heel: AutoMovieArchetypePart.use(heel),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("shaft", "base")),
      heel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("heel", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    totalKg: massKg,
  });
}
