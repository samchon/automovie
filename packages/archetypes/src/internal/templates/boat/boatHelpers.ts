import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { BoatDimension, BoatPartDimension, IBoatForm, IBoatSeat } from "./types";

export type E = IAutoMovieModelDeclaration.IExpression<string>;
export type Pt = readonly [E, E, E];
export type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
export type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
export type Matter = AutoMovieArchetypeMatter.Matter;

export const sum = (...terms: readonly E[]): E =>
  terms.length === 0 ? 0 : terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
export const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
export const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);
export const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
export const neg = (a: E): E => AutoMovieArchetypeMeasure.product([-1, a]);
export const half = (a: E): E => AutoMovieArchetypeMeasure.product([0.5, a]);

const AXES = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
} as const;

export function facingFrame(
  xyz: Pt,
  out: keyof typeof AXES,
  along?: keyof typeof AXES,
): Frame {
  return AutoMovieArchetypeLocalFrame.facing(xyz, AXES[out], along === undefined ? undefined : AXES[along]);
}

export function identityFrame(xyz: Pt = [0, 0, 0]): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, []);
}

export function mkPort(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(frame, accepts);
}

export function sharedMatter(kind: AutoMovieArchetypeMatter.Kind, color?: string): Matter {
  return color === undefined
    ? AutoMovieArchetypeMatter.shared(kind)
    : { ...AutoMovieArchetypeMatter.shared(kind), color };
}

/** Linear taper of a side between two `[station, halfWidth]` stations. */
export function tapering(at: E, a: readonly [E, E], b: readonly [E, E]): E {
  return sum(a[1], prod(div(diff(at, a[0]), diff(b[0], a[0])), diff(b[1], a[1])));
}

/** Keep only measurements for installed fittings. A sculling thwart still uses lock height/station. */
export function boatFittings<T>(
  source: Readonly<Partial<Record<BoatDimension, T>>>,
  rowing: IBoatForm["rowing"],
  fitted: boolean,
): Partial<Record<BoatDimension, T>> {
  const active = { ...source };
  if (fitted) return active;
  for (const name of [
    "bladeLength", "bladeWidth", "lockStep", "loom", "lockBar", "lockShank",
    "gripDiameter", "gripLength", "bladeThickness", "bladeClear", "oarSweep",
    "oarInboard", "oarLength",
  ] as const) {
    delete active[name];
  }
  if (rowing !== "sculls") {
    delete active.lock;
    delete active.lockAft;
  }
  return active;
}

/** Seat stations by rowing arrangement. */
export function boatSeats(
  rowing: IBoatForm["rowing"],
  count: number,
  size: Readonly<Record<BoatPartDimension, E>>,
): readonly IBoatSeat[] {
  switch (rowing) {
    case "paddles":
      return [
        { name: "thwart0", edge: size.bowSeatAhead, faces: "bow" },
        { name: "thwart1", edge: neg(size.sternSeatAstern), faces: "bow" },
      ];
    case "sweeps":
      return [
        {
          name: "thwart{bench}",
          edge: diff(
            prod(diff(AutoMovieArchetypeMeasure.quantity("{bench}"), prod(0.5, diff(count, 1))), size.thwartRoom),
            half(size.thwartDepth),
          ),
          faces: "stern",
          works: "{bench}",
        },
      ];
    case "sculls":
      return [
        { name: "thwart0", edge: size.lockAft, faces: "stern", works: "" },
        { name: "thwart1", edge: sum(size.lockAft, size.forwardThwart), faces: "stern" },
        { name: "sternSeat", edge: sum(prod(-0.5, size.length), size.sternThwart), faces: "bow" },
      ];
  }
}

/** Symbolic oar rest-dip and lift angles (degrees) from lock height above water. */
export function oarHang<D extends string>(
  rest: D,
  height: IAutoMovieModelDeclaration.IArithmetic<D>,
): Readonly<Record<"rest" | "lift", IAutoMovieModelDeclaration.IArithmetic<D | BoatDimension>>> {
  type Name = D | BoatDimension;
  const own = (name: Name) => AutoMovieArchetypeMeasure.quantity<Name>(name);
  type Value = IAutoMovieModelDeclaration.IExpression<Name>;
  const sq = (v: Value): Value => AutoMovieArchetypeMeasure.product([v, v]);
  const turn = (out: Value, above: Value, drop: Value): IAutoMovieModelDeclaration.IArithmetic<Name> =>
    AutoMovieArchetypeMeasure.sum<Name>([
      AutoMovieArchetypeMeasure.asin<Name>(
        AutoMovieArchetypeMeasure.ratio<Name>(drop, AutoMovieArchetypeMeasure.sqrt<Name>(AutoMovieArchetypeMeasure.sum<Name>([sq(out), sq(above)]))),
      ),
      AutoMovieArchetypeMeasure.atan<Name>(AutoMovieArchetypeMeasure.ratio<Name>(above, out)),
    ]);
  const outboard = AutoMovieArchetypeMeasure.difference<Name>(own("oarLength"), own("oarInboard"));
  return {
    rest: turn(
      AutoMovieArchetypeMeasure.difference<Name>(outboard, own("bladeLength")),
      AutoMovieArchetypeMeasure.product<Name>([0.5, own("bladeWidth")]),
      height,
    ),
    lift: AutoMovieArchetypeMeasure.difference<Name>(
      own(rest),
      turn(
        outboard,
        AutoMovieArchetypeMeasure.product<Name>([-0.5, own("bladeWidth")]),
        AutoMovieArchetypeMeasure.difference<Name>(height, own("bladeClear")),
      ),
    ),
  };
}

/** Constraints coupling hull, seats and oars. */
export function listBoatConstraints(
  { stern, rowing }: IBoatForm,
  thwarts: number,
  fitted: boolean,
): IAutoMovieModelConstraint<BoatDimension>[] {
  const hull: IAutoMovieModelConstraint<BoatDimension>[] = [
    AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, draft: -1 }, minimum: 0, open: "minimum", reason: "The gunwale stands over the water." }),
    AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 1, parallel: -1 }, minimum: 0, open: "minimum", reason: "The sides close toward both ends." }),
  ];
  const oared: IAutoMovieModelConstraint<BoatDimension>[] = fitted
    ? [
        AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { oarLength: 1, oarInboard: -1, bladeLength: -1 }, minimum: 0, open: "minimum", reason: "The blade stands outboard of the lock." }),
        AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { oarInboard: 1, gripLength: -1 }, minimum: 0, open: "minimum", reason: "The handle ends inboard of the lock." }),
      ]
    : [];
  const end = stern === "sharp" ? { post: -0.5 } : { transomBoard: -1 };
  const seats: IAutoMovieModelConstraint<BoatDimension>[] =
    rowing === "paddles"
      ? [
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, seatHeight: -1 }, minimum: 0, open: "minimum", reason: "The seats hang under the gunwale." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { seatHeight: 1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The seats stand over the floorboards." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, bowSeatAhead: -1, post: -0.5 }, minimum: 0, reason: "The bow seat stands behind the stem." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, sternSeatAstern: -1, thwartDepth: -1, ...end }, minimum: 0, reason: "The stern seat stands ahead of the stern's end." }),
        ]
      : rowing === "sculls"
        ? [
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { lockOverSeat: 1, lock: -1 }, minimum: 0, open: "minimum", reason: "The thwarts stand under the gunwale." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, lock: 1, lockOverSeat: -1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The thwarts stand over the floorboards." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, lockAft: -1, forwardThwart: -1, thwartDepth: -1, post: -0.5 }, minimum: 0, open: "minimum", reason: "The forward thwart stands behind the stem." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { sternThwart: 1, thwartDepth: -1, ...end }, minimum: 0, reason: "The stern seat stands ahead of the stern's end." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, lockAft: 1, sternThwart: -1 }, minimum: 0, reason: "The stern seat stands astern of the rower." }),
          ]
        : [
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, thwartBelow: -1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The thwarts stand over the floorboards." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { thwartRoom: 1, thwartDepth: -1 }, minimum: 0.1, reason: "A rower's legs pass between two thwarts." }),
            ...(fitted
              ? [
                  AutoMovieArchetypeDraw.constraint<BoatDimension>({
                    terms: {
                      parallel: 0.5,
                      thwartRoom: AutoMovieArchetypeMeasure.product<never>([0.5, AutoMovieArchetypeMeasure.difference<never>(1, thwarts)]),
                      thwartDepth: -0.5,
                      lockAft: -1,
                    },
                    minimum: 0,
                    reason: "Every oarlock stands where the sides run parallel.",
                  }),
                  AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { beam: 0.5, oarInboard: -1 }, minimum: 0, reason: "Two rowers share a thwart, so neither handle passes its middle." }),
                ]
              : []),
          ];
  return [...hull, ...oared, ...seats];
}

/** Enable mirror symmetry only when the lock step resolves to zero. */
export function levelOars(assembly: IAutoMoviePartAssembly, step: E): IAutoMoviePartAssembly {
  const zeroStep = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.gt(AutoMovieArchetypeMeasure.product([step, step]), 0));
  return {
    ...assembly,
    rig: {
      ...assembly.rig,
      symmetries: assembly.rig?.symmetries?.map((pair) => ({ ...pair, enabled: zeroStep })),
    },
  };
}

/** Wrap a parameterized boat assembly in `uses.drawn` carrying its draw and bindings. */
export function passDrawn(
  part: IAutoMoviePartAssembly,
  draw: IAutoMovieModelDraw,
  bindings: Readonly<Record<string, E>>,
): IAutoMoviePartAssembly {
  const rows = [part, ...(part.variants ?? [])];
  const mapEntries = (
    field: "ports" | "sites" | "controls" | "bands",
  ): Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use: "drawn", name, each: "copy" as const }
          : AutoMovieArchetypePart.ref("drawn", name),
      ]),
    );
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(part, { draw, bindings }) },
    joins: {},
    ...(part.groups?.length || part.forwardGroups?.length ? { forwardGroups: ["drawn"] } : {}),
    ports: mapEntries("ports"),
    sites: mapEntries("sites"),
    controls: mapEntries("controls"),
    bands: mapEntries("bands"),
  });
}

/** Build a lofted slab along Z stations with `[near, far]` X and `[low, high]` Y bounds. */
export function slabAlongLeaf(
  material: AutoMovieArchetypeMatter.Kind,
  color: string,
  stations: readonly Readonly<{
    readonly z: E;
    readonly x: readonly [E, E];
    readonly y: readonly [E, E];
  }>[],
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      ...sharedMatter(material, color),
      shape: {
        type: "loft",
        outer: stations.map(({ z, x: [near, far], y: [low, high] }) => [
          { x: near, y: low, z },
          { x: far, y: low, z },
          { x: far, y: high, z },
          { x: near, y: high, z },
        ]),
      },
    },
    ports: { base: mkPort(identityFrame()) },
    ...(drawing === undefined ? {} : { drawing }),
  });
}
