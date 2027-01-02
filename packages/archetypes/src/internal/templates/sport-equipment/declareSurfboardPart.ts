import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a surfboard with chamfered lofted deck/nose/tail, ray-mounted swept fins, symmetries and rider sites. */
export function declareSurfboardPart(input: {
  readonly model?: "5'10" | "6'0" | "6'2" | "specimen";
  readonly fins?: "none" | "single" | "side" | "thruster";
  readonly length?: M;
  readonly width?: M;
  readonly thickness?: M;
  readonly massKg?: M;
  readonly deckLength?: M;
  readonly deckWidth?: M;
  readonly frontWidth?: M;
  readonly rearWidth?: M;
  readonly gauge?: M;
  readonly tailWidth?: M;
  readonly tailBlock?: M;
  readonly tipWidth?: M;
  readonly noseWidth?: M;
  readonly tipThickness?: M;
  readonly gaugeThickness?: M;
  readonly noseRise?: M;
  readonly noseRocker?: M;
  readonly tailRise?: M;
  readonly tailRocker?: M;
  readonly railRound?: M;
  readonly gaugeRound?: M;
  readonly tipRound?: M;
  readonly footLength?: M;
  readonly palmLength?: M;
  readonly palmWidth?: M;
  readonly trunkLength?: M;
  readonly palmAhead?: M;
  readonly palmSpacing?: M;
  readonly proneBehind?: M;
  readonly frontFoot?: M;
  readonly rearFoot?: M;
  readonly finHeight?: M;
  readonly finInset?: M;
  readonly finBase?: M;
  readonly finRoot?: M;
  readonly finThickness?: M;
  readonly finSweep?: M;
  readonly finTip?: M;
  readonly finMass?: M;
  readonly sideFinInset?: M;
  readonly sideFinSpacing?: M;
  readonly colors?: Readonly<Partial<Record<"board" | "fins", string>>>;
} = {}): IAutoMoviePartAssembly {
  const inch = AutoMovieArchetypeUnits.INCH;
  const models = {
    "5'10": { length: 70 * inch, width: 18.75 * inch, thickness: 2.36 * inch },
    "6'0": { length: 72 * inch, width: 19.18 * inch, thickness: 2.4 * inch },
    "6'2": { length: 74 * inch, width: 19.5 * inch, thickness: 2.5 * inch },
  } as const;
  const model = input.model === "specimen" ? undefined : models[input.model ?? "6'0"];
  const length = input.length ?? model?.length ?? 2;
  const width = input.width ?? model?.width ?? 0.55;
  const thickness = input.thickness ?? model?.thickness ?? 0.07;
  const massKg = input.massKg ?? 3;
  const fins = input.fins ?? "none";
  const colors = { board: "#045642", fins: "#970329", ...input.colors };
  const deckLength = input.deckLength ?? AutoMovieArchetypeMeasure.product([0.5, length]);
  const deckWidth = input.deckWidth ?? AutoMovieArchetypeMeasure.product([0.8, width]);
  const frontWidth = input.frontWidth ?? AutoMovieArchetypeMeasure.product([0.9, width]);
  const rearWidth = input.rearWidth ?? AutoMovieArchetypeMeasure.product([0.93, width]);
  const gauge = input.gauge ?? 0.3048;
  const noseWidth = input.noseWidth ?? AutoMovieArchetypeMeasure.product([0.61, width]);
  const tailBlock = input.tailBlock ?? AutoMovieArchetypeMeasure.product([0.3, width]);
  const tailWidth = input.tailWidth ?? AutoMovieArchetypeMeasure.product([0.76, width]);
  const tipWidth = input.tipWidth ?? AutoMovieArchetypeMeasure.product([0.08, width]);
  const tipThickness = input.tipThickness ?? AutoMovieArchetypeMeasure.product([0.35, thickness]);
  const gaugeThickness = input.gaugeThickness ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([thickness, tipThickness])]);
  const noseRise = input.noseRise ?? AutoMovieArchetypeMeasure.product([0.023, length]);
  const noseRocker = input.noseRocker ?? AutoMovieArchetypeMeasure.product([0.07, length]);
  const tailRise = input.tailRise ?? AutoMovieArchetypeMeasure.product([0.009, length]);
  const tailRocker = input.tailRocker ?? AutoMovieArchetypeMeasure.product([0.031, length]);
  const railRound = input.railRound ?? AutoMovieArchetypeMeasure.product([0.3, thickness]);
  const gaugeRound = input.gaugeRound ?? AutoMovieArchetypeMeasure.product([0.3, gaugeThickness]);
  const tipRound = input.tipRound ?? AutoMovieArchetypeMeasure.product([0.3, tipThickness]);
  const footLength = input.footLength ?? 0.15;
  const palmLength = input.palmLength ?? AutoMovieArchetypeMeasure.product([0.15, length]);
  const palmWidth = input.palmWidth ?? AutoMovieArchetypeMeasure.product([0.18, width]);
  const trunkLength = input.trunkLength ?? AutoMovieArchetypeMeasure.product([0.3, length]);
  const level = AutoMovieArchetypeMeasure.product([0.5, deckLength]);
  const end = AutoMovieArchetypeMeasure.product([0.5, length]);
  const measured = AutoMovieArchetypeMeasure.difference(end, gauge);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const neg = (value: M): M => AutoMovieArchetypeMeasure.product([-1, value]);

  const chamfer = (z: M, across: M, rise: M, thick: M, cut: M) => {
    const hw = AutoMovieArchetypeMeasure.product([0.5, across]);
    const hh = AutoMovieArchetypeMeasure.product([0.5, thick]);
    const cy = AutoMovieArchetypeMeasure.sum([rise, hh]);
    const c = AutoMovieArchetypeMeasure.least([cut, hw, hh]);
    const xIn = AutoMovieArchetypeMeasure.difference(hw, c);
    const yIn = AutoMovieArchetypeMeasure.difference(hh, c);
    return [
      { x: neg(xIn), y: AutoMovieArchetypeMeasure.difference(cy, hh), z },
      { x: xIn, y: AutoMovieArchetypeMeasure.difference(cy, hh), z },
      { x: hw, y: AutoMovieArchetypeMeasure.difference(cy, yIn), z },
      { x: hw, y: AutoMovieArchetypeMeasure.sum([cy, yIn]), z },
      { x: xIn, y: AutoMovieArchetypeMeasure.sum([cy, hh]), z },
      { x: neg(xIn), y: AutoMovieArchetypeMeasure.sum([cy, hh]), z },
      { x: neg(hw), y: AutoMovieArchetypeMeasure.sum([cy, yIn]), z },
      { x: neg(hw), y: AutoMovieArchetypeMeasure.difference(cy, yIn), z },
    ];
  };

  const boardMaterial = { material: "composite", color: colors.board, weight: { type: "allocated" as const } };
  const topSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []),
    shape: { type: "pad", width: deckWidth, depth: deckLength },
  });
  const railSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], SPORT_FRAMES.OUT_POS_Y_ALONG_POS_Z),
    shape: { type: "handle", length: deckLength, radius: AutoMovieArchetypeMeasure.product([0.5, thickness]) },
  });
  const leftRailSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-0.5, width]), railRound, 0], SPORT_FRAMES.OUT_POS_Y_ALONG_POS_Z),
    shape: { type: "handle", length: deckLength, radius: railRound },
  });
  const rightRailSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, width]), railRound, 0], [0, Math.SQRT1_2, 0, Math.SQRT1_2]),
    shape: { type: "handle", length: deckLength, radius: railRound },
  });
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    top: topSite,
    rail: railSite,
    leftRail: leftRailSite,
    rightRail: rightRailSite,
  };
  if (input.proneBehind !== undefined) {
    sites.prone = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, input.proneBehind], []),
      shape: { type: "pad", width: deckWidth, depth: trunkLength },
    });
  }
  const hasPalms = input.palmAhead !== undefined && input.palmSpacing !== undefined;
  if (hasPalms) {
    sites.leftPush = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([neg(AutoMovieArchetypeMeasure.product([0.5, input.palmSpacing!])), thickness, neg(input.palmAhead!)], []),
      shape: { type: "pad", width: palmWidth, depth: palmLength },
    });
    sites.rightPush = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.5, input.palmSpacing!]), thickness, neg(input.palmAhead!)], []),
      shape: { type: "pad", width: palmWidth, depth: palmLength },
    });
  }
  if (input.frontFoot !== undefined) {
    sites.frontStance = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, neg(input.frontFoot)], []),
      shape: { type: "pad", width: deckWidth, depth: footLength },
    });
  }
  if (input.rearFoot !== undefined) {
    sites.rearStance = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, input.rearFoot], []),
      shape: { type: "pad", width: deckWidth, depth: footLength },
    });
  }

  const boardPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(identity, "both") };
  for (const [name, site] of Object.entries(sites)) boardPorts[name] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");

  const boardLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...boardMaterial,
      shape: {
        type: "loft",
        outer: [
          chamfer(neg(level), frontWidth, 0, thickness, railRound),
          chamfer(0, width, 0, thickness, railRound),
          chamfer(level, rearWidth, 0, thickness, railRound),
        ],
      },
    },
    ports: boardPorts,
    sites,
    drawing: SPORT_DRAWINGS.sheetY,
  });
  const noseLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...boardMaterial,
      shape: {
        type: "loft",
        outer: [
          chamfer(neg(end), tipWidth, noseRocker, tipThickness, tipRound),
          chamfer(neg(measured), noseWidth, noseRise, gaugeThickness, gaugeRound),
          chamfer(neg(level), frontWidth, 0, thickness, railRound),
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const placements: { readonly id: string; readonly x: M; readonly inset: M }[] = [];
  if (fins === "single" || fins === "thruster") placements.push({ id: "finMiddle", x: 0, inset: input.finInset ?? 0.09 });
  if (fins === "side" || fins === "thruster") {
    const spacing = input.sideFinSpacing ?? 0.29;
    const inset = input.sideFinInset ?? 0.28;
    placements.push(
      { id: "finLeft", x: neg(AutoMovieArchetypeMeasure.product([0.5, spacing])), inset },
      { id: "finRight", x: AutoMovieArchetypeMeasure.product([0.5, spacing]), inset },
    );
  }
  const finBase = input.finBase ?? 0.112;
  const halfBase = AutoMovieArchetypeMeasure.product([0.5, finBase]);
  const tailPorts: Record<string, import("@automovie/interface").IAutoMoviePartLeaf.IPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
  };
  for (const { id, x, inset } of placements) {
    const fz = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(end, inset), halfBase);
    tailPorts[id] = {
      frame: AutoMovieArchetypeLocalFrame.quaternion([x, neg(length), fz], SPORT_FRAMES.OUT_NEG_Y_ALONG_POS_Z),
      accepts: "support",
      project: AutoMovieArchetypeLocalFrame.projectRay("enter", [0, 1, 0]),
    };
  }
  const tailLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...boardMaterial,
      shape: {
        type: "loft",
        outer: [
          chamfer(level, rearWidth, 0, thickness, railRound),
          chamfer(measured, tailWidth, tailRise, gaugeThickness, gaugeRound),
          chamfer(end, tailBlock, tailRocker, tipThickness, tipRound),
        ],
      },
    },
    ports: tailPorts,
  });

  const frame = AutoMovieArchetypePart.frame({
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
  });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    frame: AutoMovieArchetypePart.use(frame),
    board: AutoMovieArchetypePart.use(boardLeaf),
    nose: AutoMovieArchetypePart.use(noseLeaf),
    tail: AutoMovieArchetypePart.use(tailLeaf),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    board: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("board", "base")),
    nose: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("nose", "base")),
    tail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("tail", "base")),
  };
  const finMass = input.finMass ?? 0.06;
  if (placements.length > 0) {
    const finHeight = input.finHeight ?? 0.115;
    const finTip = input.finTip ?? 0.03;
    const finSweep = input.finSweep ?? 0.09;
    const finThickness = input.finThickness ?? 0.006;
    const finRoot = input.finRoot ?? 0.006;
    const finLeaf = AutoMovieArchetypePart.leaf({
      element: {
        material: "composite",
        color: colors.fins,
        weight: { type: "measured", kg: finMass },
        shape: {
          type: "extrusion",
          outer: [
            { x: neg(halfBase), y: neg(finRoot) },
            { x: halfBase, y: neg(finRoot) },
            { x: halfBase, y: 0 },
            { x: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.difference(finSweep, halfBase), finTip]), y: finHeight },
            { x: AutoMovieArchetypeMeasure.difference(finSweep, halfBase), y: finHeight },
            { x: neg(halfBase), y: 0 },
          ],
          depth: finThickness,
        },
      },
      ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
      drawing: SPORT_DRAWINGS.surfboardFin,
    });
    for (const { id } of placements) {
      uses[id] = AutoMovieArchetypePart.use(finLeaf);
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("tail", id),
        AutoMovieArchetypePart.ref(id, "base"),
      );
    }
  }
  const exportedSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  for (const name of Object.keys(sites)) exportedSites[name] = AutoMovieArchetypePart.ref("board", name);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...exportedSites },
    sites: exportedSites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [
            ["leftRail", "rightRail"],
            ...(hasPalms ? ([["leftPush", "rightPush"]] as const) : []),
          ],
        }),
      ],
    },
    totalKg: AutoMovieArchetypeMeasure.sum([massKg, AutoMovieArchetypeMeasure.product([placements.length, finMass])]),
  });
}
