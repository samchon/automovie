import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareOarlock } from "./declareOarlock";

/**
 * One sculler's place: a seat sliding on two rails over a board across the hull,
 * two sloping footplates on a bar, and a pair of sculls in locks at the riggers'
 * ends, each turning in the sweep, the dip and the feather.
 *
 * @param station Which of the two places.
 * @param at The seat's place along the shell at the catch, metres.
 * @param form How the shell and its fittings are made.
 * @param colors The color of each part.
 */
export function declareSculler(
  station: AutoMovieArchetypeDoubleScull.Station,
  at: Expr,
  { place, rigger, section }: AutoMovieArchetypeDoubleScull.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeDoubleScull.Colored, string>>,
): Pick<
  IAutoMovieModelDeclaration<Affordance, Dimension>,
  "parts" | "fits" | "connections" | "joints" | "relations" | "sites"
> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const carbon = { color: colors.carbon };
  const top: Expr = own("seatHeight");
  const travel: Expr = own("slideTravel");
  const railTop: Expr = difference(top, place.seat);
  const railUnder: Expr = difference(railTop, place.railHigh);
  const run: Expr = sum(travel, own("seatDepth"));
  const inboard: Expr = own("oarInboard");
  const outboard: Expr = difference(own("oarLength"), inboard);
  const grip: Expr = own("gripDiameter");
  const low: Expr = sum(top, own("workHeight"));
  // The rower faces aft, so the left scull stands toward -X; its lock is the
  // higher one.
  const sculls = (
    [
      ["Left", -1],
      ["Right", 1],
    ] as const
  ).map(([side, sign]) => {
    const height: Expr = sign < 0 ? sum(low, own("workStep")) : low;
    return {
      name: `${station}${side}` as const,
      sign,
      about: (up: Expr, fore: Expr): Anchor => ({
        part: null,
        axes: "model",
        offset: {
          x: scaled(scaled<never>(0.5, sign), own("span")),
          y: sum(height, up),
          z: difference(sum(at, fore), own("lockAstern")),
        },
      }),
    };
  });
  type Scull = (typeof sculls)[number];
  const locks = sculls.map(({ name, about }) =>
    declareOarlock<Dimension>({
      name,
      about,
      rise: rigger.under,
      loom: own("loom"),
      thick: rigger.lock,
      shank: rigger.shank,
      closed: true,
      color: colors.carbon,
    }),
  );
  // A place along the loom, metres outboard of the lock. The right scull rests
  // level, and the left one turns until its handle crosses over the right.
  const along = ({ about, sign }: Scull, distance: Expr): Anchor => ({
    ...about(0, 0),
    ...(sign < 0
      ? {
          until: {
            about: { x: 0, y: 0, z: 1 },
            point: { x: scaled(0.5, own("span")), y: 0, z: 0 },
            plane: { part: null, offset: { y: sum(low, own("handleStep")) } },
          },
        }
      : {}),
    reach: { x: scaled(sign, distance) },
  });
  const gripEnd: Expr = difference(own("gripLength"), inboard);
  // Where the hull's inner side stands at a height and a place along it.
  const side = (sign: 1 | -1, y: Expr, z: Expr): Anchor => ({
    part: "shell",
    cast: {
      from: { part: null, offset: { y, z } },
      toward: { x: sign, y: 0, z: 0 },
    },
  });
  const boardAft: Expr = difference(at, scaled(0.5, own("seatDepth")));
  const boxes = declareBoxes<Dimension>([
    ...[-1, 1].map(
      (sign): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension> => ({
        id: `${station}-rail-${sign}`,
        size: [place.railWide, place.railHigh, run],
        on: {
          part: null,
          offset: { x: scaled<never>(scaled<never>(0.5, sign), place.railsApart), y: railUnder, z: boardAft },
        },
        by: { y: "min", z: "min" },
        ...carbon,
      }),
    ),
    {
      id: `${station}-seat`,
      size: [own("seatWidth"), place.seat, own("seatDepth")],
      on: { part: null, offset: { y: top, z: at } },
      by: { y: "max" },
      ...carbon,
    },
    ...sculls.flatMap(
      (scull): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>[] => [
        {
          // From the heel up toward the stern.
          id: `${scull.name}-footplate`,
          size: [own("plateWidth"), place.plate, own("plateDepth")],
          on: {
            part: null,
            offset: {
              x: scaled(scaled<never>(0.5, scull.sign), own("plateSpacing")),
              y: difference(top, own("heelDrop")),
              z: difference(at, own("heelAstern")),
            },
            turn: { x: own("plateTilt") },
          },
          by: { y: "max", z: "max" },
          ...carbon,
        },
        {
          id: `${scull.name}-blade`,
          size: [own("bladeLength"), own("bladeWidth"), own("bladeThickness")],
          on: along(scull, outboard),
          by: { x: scull.sign > 0 ? "max" : "min" },
          color: colors.deck,
        },
      ],
    ),
  ]);
  const sweep: Expr = own("oarSweep");
  const crossed: Expr = scaled(0.25, sweep);
  const clear: Expr = scaled(0.5, sweep);
  const raise: Expr = own("oarRaise");
  const lower: Expr = scaled(-1, own("oarLower"));
  // Synchronized sculling stroke poses: handles cross level near mid-sweep
  // and dip through full oarRaise / -oarLower once swept apart toward catch and finish.
  const synchronized = (
    turn?: Expr,
    lift?: Expr,
  ): readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelRelation.IStand<Affordance>,
    Dimension
  >[] => [
    ...(turn === undefined
      ? []
      : [
          { joint: `${station}LeftSweep` as const, at: [turn] },
          { joint: `${station}RightSweep` as const, at: [turn] },
        ]),
    ...(lift === undefined
      ? []
      : [
          { joint: `${station}LeftDip` as const, at: [lift] },
          { joint: `${station}RightDip` as const, at: [lift] },
        ]),
  ];
  const strokePoses = [
    [],
    synchronized(crossed, undefined),
    synchronized(scaled(-1, crossed), undefined),
    ...[clear, scaled(-1, clear), sweep, scaled(-1, sweep)].flatMap((turn) =>
      [undefined, raise, lower].map((lift) => synchronized(turn, lift)),
    ),
  ];
  return {
    parts: [
      ...boxes.parts,
      {
        // Across the hull under the rails, from side to side.
        id: `${station}-board`,
        shape: {
          type: "loft",
          outer: [boardAft, sum(boardAft, run)].map((z) => [
            side(-1, railUnder, z),
            side(1, railUnder, z),
            side(1, difference(railUnder, own("wall")), z),
            side(-1, difference(railUnder, own("wall")), z),
          ]),
        },
        color: colors.board,
      },
      {
        // The bar behind the footplates, from side to side.
        id: `${station}-foot-bar`,
        shape: {
          type: "strut",
          radius: scaled<never>(0.5, place.bar),
          from: footBarEnd(station, "Left"),
          to: footBarEnd(station, "Right"),
        },
        ...carbon,
      },
      ...sculls.flatMap((scull, k): Part[] => [
        // Two stays from the gunwale meet at the lock's shank.
        ...[rigger.fore, scaled<never>(-1, rigger.aft)].map(
          (fore, stay): Part => ({
            id: `${scull.name}-rigger-${stay}`,
            shape: {
              type: "strut",
              radius: scaled<never>(0.5, rigger.thick),
              from: {
                part: null,
                offset: {
                  // The middle of the gunwale's thickness.
                  x: scaled({ operator: "/" as const, left: scaled<never>(scaled<never>(scull.sign, section.rim), sum<never>(1, section.inner)), right: 4 }, own("beam")),
                  y: own("rim"),
                  z: sum(at, fore),
                },
              },
              to: scull.about(scaled<never>(-1, rigger.under), 0),
            },
            ...carbon,
          }),
        ),
        ...locks[k]!.parts,
        {
          id: `${scull.name}-grip`,
          shape: {
            type: "strut",
            radius: scaled(0.5, grip),
            // Toward the handle's end.
            from: along(scull, gripEnd),
            to: along(scull, scaled(-1, inboard)),
          },
          ...carbon,
        },
        {
          id: `${scull.name}-shaft`,
          shape: {
            type: "strut",
            radius: scaled(0.5, own("loom")),
            from: along(scull, gripEnd),
            // To the blade's inner face.
            to: {
              part: `${scull.name}-blade`,
              align: { x: scull.sign > 0 ? "min" : "max" },
            },
          },
          ...carbon,
        },
      ]),
    ],
    fits: [
      ...locks.map(({ fit }) => fit),
      // The stays are bolted through the gunwale and meet round the lock's shank.
      ...sculls.map(({ name }) => ({
        parts: ["shell", `${name}-rigger-0`, `${name}-rigger-1`, `lock-${name}-shank`],
        depth: larger(scaled<never>(0.5, rigger.thick), scaled<never>(0.5, rigger.shank)),
      })),
      // The footplates rest on the middle of the bar behind them.
      {
        parts: ["shell", `${station}-foot-bar`, ...sculls.map(({ name }) => `${name}-footplate`)],
        depth: scaled<never>(0.5, place.bar),
      },
    ],
    connections: boxes.connections,
    joints: [
      {
        id: `${station}Slide`,
        kind: "slider",
        at: {
          part: null,
          offset: { y: railTop, z: at },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel,
        carries: [`${station}-seat`],
      },
      ...sculls.flatMap(
        ({ name, sign, about }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelJoint<Affordance>,
          Dimension
        >[] => [
          {
            id: `${name}Sweep`,
            kind: "hinge",
            at: {
              ...about(0, 0),
              facing: {
                out: { x: 0, y: -sign, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            travel: own("oarSweep"),
            reverse: own("oarSweep"),
            carries: ["shank", "saddle", "horn-0", "horn-1", "keeper"].map(
              (part) => `lock-${name}-${part}`,
            ),
          },
          {
            id: `${name}Dip`,
            kind: "hinge",
            at: {
              ...about(0, 0),
              facing: {
                out: { x: 0, y: 0, z: sign },
                along: { x: sign, y: 0, z: 0 },
              },
            },
            travel: own("oarRaise"),
            reverse: own("oarLower"),
            carries: [`${name}-grip`, `${name}-shaft`],
            rides: `${name}Sweep`,
          },
          {
            // Both blades turn about the shaft toward +X. Its local Y runs outboard.
            id: `${name}Feather`,
            kind: "hinge",
            at: {
              part: `${name}-shaft`,
              facing: { out: { x: 0, y: sign, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel: 90,
            carries: [`${name}-blade`],
            rides: `${name}Dip`,
          },
        ],
      ),
    ],
    relations: [
      {
        type: "apart",
        things: sculls.map(({ name }) => `${name}-footplate`),
        from: ["shell", `${station}-board`],
      },
      {
        type: "apart",
        things: [`${station}-seat`],
        from: ["shell", ...sculls.map(({ name }) => `${name}-footplate`)],
      },
      {
        type: "apart",
        things: sculls.map(({ name }) => `${name}-shaft`),
        from: ["shell"],
      },
      {
        type: "apart",
        things: [`${station}Left-grip`, `${station}Left-shaft`],
        from: [`${station}Right-grip`, `${station}Right-shaft`],
        poses: strokePoses,
      },
    ],
    sites: [
      sitting({
        id: `${station}Seat`,
        at: {
          part: `${station}-seat`,
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        depth: own("seatDepth"),
        width: own("seatWidth"),
      }),
      ...sculls.flatMap(
        ({ name, sign }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        >[] => [
          {
            id: `${name}Foot`,
            at: {
              part: `${name}-footplate`,
              align: { y: "max" },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
            },
            width: own("plateWidth"),
            depth: own("plateDepth"),
          },
          {
            id: `${name}Grip`,
            symmetry: "round",
            at: {
              part: `${name}-grip`,
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
            },
            aperture: grip,
            length: own("gripLength"),
          },
          {
            id: `${name}Tip`,
            at: {
              part: `${name}-blade`,
              align: { x: sign > 0 ? "max" : "min" },
              facing: {
                out: { x: sign, y: 0, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            width: own("bladeThickness"),
            depth: own("bladeWidth"),
          },
        ],
      ),
    ],
  };
}
type Affordance = AutoMovieArchetypeDoubleScull.Affordance;
type Dimension = AutoMovieArchetypeDoubleScull.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** The hull's inner side abreast of the middle of one footplate's back. */
function footBarEnd(
  station: AutoMovieArchetypeDoubleScull.Station,
  side: AutoMovieArchetypeDoubleScull.Side,
): Anchor {
  return {
    part: "shell",
    cast: {
      from: { part: `${station}${side}-footplate`, align: { y: "min" } },
      toward: { x: side === "Left" ? -1 : 1, y: 0, z: 0 },
    },
  };
}
