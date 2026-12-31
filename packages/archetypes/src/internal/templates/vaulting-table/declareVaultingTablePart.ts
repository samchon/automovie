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
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeVaultingTable } from "../../../templates/sport/AutoMovieArchetypeVaultingTable";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;

interface ISite { readonly at: P; readonly surface: Surface; readonly width?: M; readonly depth?: M; }
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: M }[];
  readonly material: string;
  readonly color: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
function place(at: P, turn?: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: M }[]): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.turns(at, turn as readonly AutoMovieArchetypeLocalFrame.Turn[]);
}
function standing(input: {
  readonly base: string; readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = { base: { frame: place([0, 0, 0]), accepts: "both" } };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref(input.base, "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(input.sites)) {
    const frame = place(site.at);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = {
      frame, surface: site.surface,
      ...(site.width === undefined ? {} : { width: site.width }),
      ...(site.depth === undefined ? {} : { depth: site.depth }),
    };
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, color: solid.color, roughness: 0.8,
          weight: { type: "allocated" },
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
    uses, joins, ports, sites, totalKg: input.totalKg,
  });
}

const COLORS = { top: "#2f5d9e", frame: "#55595f" } as const;

/** A gymnastics vaulting table with a padded curved top on a pedestal. */
export function declareVaultingTablePart(
  input: AutoMovieArchetypeVaultingTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeVaultingTable.Kind = input.kind ?? "men";
  const height: M = input.height ?? (kind === "men" ? 1.35 : 1.25);
  const length: M = input.length ?? 1.2;
  const width: M = input.width ?? 0.9;
  const baseThickness: M = input.baseThickness ?? 0.05;
  const columnDiameter: M = input.columnDiameter ?? 0.12;
  const topThickness: M = input.topThickness ?? 0.25;
  const noseLength: M = input.noseLength ?? 0.3;
  const noseDrop: M = input.noseDrop ?? 0.12;
  const massKg: M = input.massKg ?? 80;
  const colors = { ...COLORS, ...input.colors };
  const halfL: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const topBottomY: M = AutoMovieArchetypeMeasure.difference(height, topThickness);
  const colHeight: M = AutoMovieArchetypeMeasure.difference(topBottomY, baseThickness);
  const halfBase: M = AutoMovieArchetypeMeasure.product([0.5, baseThickness]);
  const halfCol: M = AutoMovieArchetypeMeasure.product([0.5, columnDiameter]);

  const topDrawing = AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([-0.5, width]) },
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([0.5, width]) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: ([
      [0, 0.16], [0.02, 0.07], [0.05, 0.02], [0.09, 0],
      [0.91, 0], [0.95, 0.02], [0.98, 0.07], [1, 0.16],
    ] as const).map(([at, inset]) => {
      const drawn: M = AutoMovieArchetypeMeasure.product([inset, topThickness]);
      const inner: M = AutoMovieArchetypeMeasure.difference(halfL, drawn);
      return {
        at,
        section: {
          type: "polygon" as const,
          points: [
            { x: AutoMovieArchetypeMeasure.product([-1, inner]), y: drawn },
            { x: inner, y: drawn },
            { x: inner, y: AutoMovieArchetypeMeasure.difference(topThickness, drawn) },
            {
              center: { x: AutoMovieArchetypeMeasure.difference(noseLength, halfL), y: AutoMovieArchetypeMeasure.difference(topThickness, noseDrop) },
              radii: { x: AutoMovieArchetypeMeasure.difference(noseLength, drawn), y: AutoMovieArchetypeMeasure.difference(noseDrop, drawn) },
              from: 90, to: 180,
            },
          ],
        },
      };
    }),
  });

  return standing({
    base: "table", family: "vaultingTable", totalKg: massKg,
    solids: {
      base: {
        material: "steel", color: colors.frame,
        shape: { type: "box", width, height: baseThickness, depth: length },
        at: [0, halfBase, 0],
        drawing: AutoMovieArchetypeFinish.eased({ edge: 0.06 }),
      },
      column: {
        material: "steel", color: colors.frame,
        shape: { type: "tube", stations: [{ y: 0, outer: halfCol }, { y: colHeight, outer: halfCol }] },
        at: [0, baseThickness, 0],
      },
      top: {
        material: "composite", color: colors.top,
        shape: {
          type: "extrusion",
          depth: width,
          outer: [
            { x: AutoMovieArchetypeMeasure.product([-1, halfL]), y: 0 },
            { x: halfL, y: 0 },
            { x: halfL, y: topThickness },
            {
              center: {
                x: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, halfL]), noseLength]),
                y: AutoMovieArchetypeMeasure.difference(topThickness, noseDrop),
              },
              radii: { x: noseLength, y: noseDrop },
              from: 90, to: 180,
            },
          ],
        },
        at: [0, topBottomY, 0],
        turn: [{ axis: "y", degrees: -90 }],
        drawing: topDrawing,
      },
    },
    sites: {
      top: {
        at: [0, height, AutoMovieArchetypeMeasure.product([0.5, noseLength])],
        surface: { type: "rectangle", width, depth: AutoMovieArchetypeMeasure.difference(length, noseLength) },
        width, depth: AutoMovieArchetypeMeasure.difference(length, noseLength),
      },
    },
  });
}
