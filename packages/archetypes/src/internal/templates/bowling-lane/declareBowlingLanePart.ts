import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBowlingLane } from "../../../templates/sport/AutoMovieArchetypeBowlingLane";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = readonly [number, number, number, number]
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;
interface ISite { readonly at: P; readonly turn?: Turn; readonly surface: Surface; }
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly material: string;
  readonly color: string;
  readonly weight?: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  if (turn === undefined) return AutoMovieArchetypeLocalFrame.turns(at, []);
  if ("turns" in turn) return AutoMovieArchetypeLocalFrame.turns(at, turn.turns);
  if ("out" in turn) return AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
  return AutoMovieArchetypeLocalFrame.quaternion(at, turn as readonly [number, number, number, number]);
}
function standing(input: {
  readonly base: string; readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
  readonly rig: IAutoMoviePartAssembly.IRig;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = { base: { frame: place([0, 0, 0]), accepts: "both" } };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref(input.base, "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(input.sites)) {
    const frame = place(site.at, site.turn);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = { frame, surface: site.surface };
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, color: solid.color, roughness: 0.8,
          weight: solid.weight ?? { type: "allocated" },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
      }),
    );
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(input.base, `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses[input.base] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  return AutoMovieArchetypePart.assemble({
    base: input.base, draw: { family: input.family, units: {} },
    uses, joins, ports, sites, totalKg: input.totalKg, rig: input.rig,
  });
}

const INCH = 0.0254;
const REF = {
  spacing: 12 * INCH, headpin: 720 * INCH, pit: 34.1875 * INCH, approach: 180 * INCH,
  foulLine: INCH, gutter: 9.25 * INCH, gutterDrop: 0.11, slab: 0.12,
  spot: 1.125 * INCH, inlay: 0.0005,
} as const;
const COLORS = {
  approach: "#b68b52", foulLine: "#24201e", lane: "#d8ad67", gutters: "#51555b", pins: "#7a5d39",
} as const;
const PIN_NAMES = [
  "pin1", "pin2", "pin3", "pin4", "pin5", "pin6", "pin7", "pin8", "pin9", "pin10",
] as const;
const PIN_GRID: readonly (readonly [number, number])[] = [
  [0, 0], [1, 0.5], [1, -0.5], [2, 1], [2, 0], [2, -1], [3, 1.5], [3, 0.5], [3, -0.5], [3, -1.5],
];
const SITE_TURN = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

/** A ten-pin bowling lane with approach, foul line, gutters and pin spots. */
export function declareBowlingLanePart(
  input: AutoMovieArchetypeBowlingLane.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: M = input.width ?? 41.5 * INCH;
  const spacing: M = input.spacing ?? REF.spacing;
  const headpin: M = input.headpin ?? REF.headpin;
  const pit: M = input.pit ?? REF.pit;
  const approach: M = input.approach ?? REF.approach;
  const foulLine: M = input.foulLine ?? REF.foulLine;
  const gutter: M = input.gutter ?? REF.gutter;
  const gutterDrop: M = input.gutterDrop ?? REF.gutterDrop;
  const slab: M = input.slab ?? REF.slab;
  const spot: M = input.spot ?? REF.spot;
  const inlay: M = input.inlay ?? REF.inlay;
  const massKg: M = input.massKg ?? 1000;
  const colors = { ...COLORS, ...input.colors };
  const laneDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.04 });

  const length: M = AutoMovieArchetypeMeasure.sum([headpin, pit]);
  const across: M = AutoMovieArchetypeMeasure.sum([width, AutoMovieArchetypeMeasure.product([2, gutter])]);
  const halfSlab: M = AutoMovieArchetypeMeasure.product([0.5, slab]);
  const approachDepth: M = AutoMovieArchetypeMeasure.difference(approach, foulLine);
  const gutterX: M = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, gutter])]);
  const gutterTopY: M = AutoMovieArchetypeMeasure.product([-1, gutterDrop]);
  const rowPitch: M = AutoMovieArchetypeMeasure.product([spacing, AutoMovieArchetypeMeasure.cos(30)]);
  const solidWidth: M = AutoMovieArchetypeMeasure.product([-1, halfSlab]);
  const gutterY: M = AutoMovieArchetypeMeasure.difference(gutterTopY, halfSlab);

  const solids: Record<string, ISolid> = {
    foulLine: {
      material: "wood", color: colors.foulLine,
      shape: { type: "box", width: across, height: slab, depth: foulLine },
      at: [0, solidWidth, AutoMovieArchetypeMeasure.product([-0.5, foulLine])],
    },
    approach: {
      material: "wood", color: colors.approach,
      shape: { type: "box", width: across, height: slab, depth: approachDepth },
      at: [0, solidWidth, AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([foulLine, AutoMovieArchetypeMeasure.product([0.5, approachDepth])])])],
    },
    lane: {
      material: "wood", color: colors.lane,
      shape: { type: "box", width, height: slab, depth: length },
      at: [0, solidWidth, AutoMovieArchetypeMeasure.product([0.5, length])],
    },
    leftGutter: {
      material: "composite", color: colors.gutters,
      shape: { type: "box", width: gutter, height: slab, depth: length },
      at: [gutterX, gutterY, AutoMovieArchetypeMeasure.product([0.5, length])], drawing: laneDrawing,
    },
    rightGutter: {
      material: "composite", color: colors.gutters,
      shape: { type: "box", width: gutter, height: slab, depth: length },
      at: [AutoMovieArchetypeMeasure.product([-1, gutterX]), gutterY, AutoMovieArchetypeMeasure.product([0.5, length])], drawing: laneDrawing,
    },
  };
  const sites: Record<string, ISite> = {
    approach: { at: [0, 0, AutoMovieArchetypeMeasure.product([-0.5, approach])], surface: { type: "rectangle", width: across, depth: approach } },
    lane: { at: [0, 0, AutoMovieArchetypeMeasure.product([0.5, length])], surface: { type: "rectangle", width, depth: length } },
    leftGutter: { at: [gutterX, gutterTopY, AutoMovieArchetypeMeasure.product([0.5, length])], surface: { type: "rectangle", width: gutter, depth: length } },
    rightGutter: { at: [AutoMovieArchetypeMeasure.product([-1, gutterX]), gutterTopY, AutoMovieArchetypeMeasure.product([0.5, length])], surface: { type: "rectangle", width: gutter, depth: length } },
    foulLine: { at: [0, 0, 0], turn: SITE_TURN, surface: { type: "point" } },
  };
  PIN_GRID.forEach(([row, col], index) => {
    const id = PIN_NAMES[index]!;
    const px: M = AutoMovieArchetypeMeasure.product([col, spacing]);
    const pz: M = AutoMovieArchetypeMeasure.sum([headpin, AutoMovieArchetypeMeasure.product([row, rowPitch])]);
    solids[id] = {
      material: "wood", color: colors.pins,
      shape: { type: "tube", stations: [{ y: 0, outer: spot }, { y: inlay, outer: spot }] },
      at: [px, 0, pz],
    };
    sites[id] = { at: [px, inlay, pz], surface: { type: "round", radius: spot } };
  });
  return standing({
    base: "lane", family: "bowlingPinTriangle", totalKg: massKg, solids, sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror", across: "x",
          pairs: [
            ["leftGutter", "rightGutter"], ["pin2", "pin3"], ["pin4", "pin6"],
            ["pin7", "pin10"], ["pin8", "pin9"],
          ],
        }),
      ],
    },
  });
}
