import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { kendoDoPlateForm } from "./kendoDoPlateForm";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a kendo do breastplate with curved plate, sweep drawing, padded chest, struck sites and pressed padding. */
export function declareKendoDoPart(input: {
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly wrap?: M;
  readonly plateHeight?: M;
  readonly padThickness?: M;
  readonly chestArc?: M;
  readonly massKg?: M;
  readonly pressed?: IAutoMovieRigMaterial.IPressed;
  readonly colors?: Readonly<Partial<Record<"plate" | "pad", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.36;
  const height = input.height ?? 0.4;
  const depth = input.depth ?? 0.06;
  const padThickness = input.padThickness ?? 0.02;
  const plateHeight = input.plateHeight ?? AutoMovieArchetypeMeasure.product([0.62, height]);
  const wrap = input.wrap ?? AutoMovieArchetypeMeasure.product([0.45, width]);
  const chestArc = input.chestArc ?? 110;
  const massKg = input.massKg ?? 1.2;
  const colors = { plate: "#2b1d1a", pad: "#27304a", ...input.colors };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const foot = AutoMovieArchetypeMeasure.product([-0.5, height]);
  const back = AutoMovieArchetypeMeasure.difference(depth, wrap);
  const chestHeight = AutoMovieArchetypeMeasure.difference(height, plateHeight);
  const plateMidY = AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([0.5, plateHeight])]);
  const half = AutoMovieArchetypeMeasure.product([0.5, width]);
  const chestHalfArc = AutoMovieArchetypeMeasure.product([0.5, chestArc]);
  const band = (from: M, to: M) => [
    { center: { x: 0, y: 0 }, radii: { x: half, y: wrap }, from, to },
    {
      center: { x: 0, y: 0 },
      radii: {
        x: AutoMovieArchetypeMeasure.difference(half, padThickness),
        y: AutoMovieArchetypeMeasure.difference(wrap, padThickness),
      },
      from: to,
      to: from,
    },
  ];
  const plate = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "extrusion", outer: band(0, 180), depth: plateHeight },
      material: "composite",
      color: colors.plate,
      weight: { type: "allocated", share: 0.65 },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
    drawing: kendoDoPlateForm({ half, wrap, pad: padThickness, plateHeight }),
  });
  const chest = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "extrusion",
        outer: band(
          AutoMovieArchetypeMeasure.difference(90, chestHalfArc),
          AutoMovieArchetypeMeasure.sum([90, chestHalfArc]),
        ),
        depth: chestHeight,
      },
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated", share: 0.35 },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const strike = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.cos(45), half]);
  const strikeZ = AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sin(45), wrap])]);
  const wear = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Z),
  });
  const hidari = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([strike, plateMidY, strikeZ], [0.5, 0.5, -0.5, 0.5]),
  });
  const migi = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-1, strike]), plateMidY, strikeZ], [-0.5, 0.5, 0.5, 0.5]),
  });
  const sites = { wear, hidariDo: hidari, migiDo: migi };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    plateMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, plateMidY, back], SPORT_FRAMES.Y_TO_POS_Z),
      "support",
    ),
    chestMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, AutoMovieArchetypeMeasure.sum([foot, plateHeight, AutoMovieArchetypeMeasure.product([0.5, chestHeight])]), back],
        SPORT_FRAMES.Y_TO_POS_Z,
      ),
      "support",
    ),
  };
  for (const [name, site] of Object.entries(sites)) ports[name] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      plate: AutoMovieArchetypePart.use(plate),
      chest: AutoMovieArchetypePart.use(chest),
    },
    joins: {
      plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "plateMount"), AutoMovieArchetypePart.ref("plate", "base")),
      chest: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "chestMount"), AutoMovieArchetypePart.ref("chest", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
      hidariDo: AutoMovieArchetypePart.ref("frame", "hidariDo"),
      migiDo: AutoMovieArchetypePart.ref("frame", "migiDo"),
    },
    sites: {
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
      hidariDo: AutoMovieArchetypePart.ref("frame", "hidariDo"),
      migiDo: AutoMovieArchetypePart.ref("frame", "migiDo"),
    },
    totalKg: massKg,
    ...(input.pressed === undefined ? {} : { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }),
  });
}
