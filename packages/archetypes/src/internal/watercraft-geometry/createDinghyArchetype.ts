import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { scaled } from "../authored-measures/scaled";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DINGHY_BANDS } from "./DINGHY_BANDS";
import { DINGHY_DECK } from "./DINGHY_DECK";
import { DINGHY_EXTENSION } from "./DINGHY_EXTENSION";
import { DINGHY_FLOOR } from "./DINGHY_FLOOR";
import { DINGHY_HULL_SOURCE } from "./DINGHY_HULL_SOURCE";
import { DINGHY_PAINT } from "./DINGHY_PAINT";
import { DINGHY_RIG_SOURCE } from "./DINGHY_RIG_SOURCE";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import { DINGHY_UNITS } from "./DINGHY_UNITS";
import type { IHullSection } from "./IHullSection";
import { around } from "./around";
import { declareHullWall } from "./declareHullWall";

type Affordance = AutoMovieArchetypeDinghy.Affordance;
type Dimension = AutoMovieArchetypeDinghy.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type DinghyAnchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;
type DinghySection = IAutoMovieModelDeclaration.IBind<IHullSection, Dimension>;

/** The hull's thickness, metres. */
const PLANK: number = 0.017;

/** A frame whose `+Y` stands up and whose `+X` points to the bow. */
const FORWARD: Pick<IAutoMovieModelAnchor, "axes" | "facing"> = {
  axes: "model",
  facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
};

/** A level axis on which a positive turn lifts what points to the bow. */
const LIFTING: Pick<IAutoMovieModelAnchor, "axes" | "facing"> = {
  axes: "model",
  facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
};

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source: `Supply the complete rigged dinghy mass in kilograms (${DINGHY_HULL_SOURCE}; ${DINGHY_RIG_SOURCE}).`,
};

/** A two-person sailing dinghy with an open footwell. */
export function createDinghyArchetype(
  params: AutoMovieArchetypeDinghy.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const length: Expr = { dimension: "length" };
  const beam: Expr = { dimension: "beam" };
  const boom: Expr = { dimension: "boom" };
  const luff: Expr = { dimension: "luff" };
  const rim: number = 0.31;
  // Station, half-beam at the rim and keel.
  const section = (z: Expr, half: Expr, keel: number): DinghySection => ({
    z,
    outer: [
      [half, rim],
      [scaled(0.76, half), keel + 0.06],
      [scaled(0.44, half), keel],
    ],
    inner: [
      [scaled(0.94, half), rim],
      [scaled(0.94 * 0.76, half), keel + 0.06 + PLANK],
      [scaled(0.94 * 0.44, half), keel + PLANK],
    ],
  });
  const stern: DinghySection = section(
    scaled(-0.5, length),
    scaled(0.39, beam),
    -0.1,
  );
  const bow: DinghySection = section(scaled(0.5, length), 0.02, 0.12);

  // The gooseneck, where the boom and the sail's foot meet the mast.
  const tack: DinghyAnchor = {
    part: null,
    offset: { y: 1.18, z: scaled(0.25, length) },
  };
  // The share of the sail's height its coloured head starts at.
  const seam: number = 0.29;
  // Aft of and above the gooseneck.
  const rigged = (aft: Expr, up: Expr): DinghyAnchor => ({
    ...tack,
    reach: { y: up, z: scaled(-1, aft) },
  });
  // Where the seam meets the sail's free edge, which runs from clew to head.
  const seamed: DinghyAnchor = { part: "leech", station: { at: seam } };
  const sail = (
    part: string,
    color: string,
    corners: readonly DinghyAnchor[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: part,
    shape: {
      type: "loft",
      outer: [-0.006, 0.006].map((x) =>
        corners.map(
          (corner): DinghyAnchor => ({
            ...corner,
            axes: "model",
            offset: { ...corner.offset, x },
          }),
        ),
      ),
    },
    color,
  });
  const sheet = {
    block: { y: DINGHY_FLOOR + 0.11, z: -0.05 },
    hand: { y: 0.7, z: 0.45 },
  };
  const pivot: DinghyAnchor = {
    part: null,
    offset: { y: 0.32, z: scaled(-0.5, length) },
  };
  const tiller: DinghyAnchor = {
    part: null,
    offset: { y: 0.42, z: -0.95 },
  };
  const boxes = declareBoxes<Dimension>([
    {
      id: "cockpit",
      size: [scaled(0.78, beam), 0.055, scaled(0.62, length)],
      on: {
        part: null,
        offset: { y: DINGHY_FLOOR, z: scaled(-0.11, length) },
      },
      by: { y: "max" },
      color: DINGHY_DECK,
    },
    {
      id: "daggerboard",
      size: [0.046, 0.56, 0.29],
      on: { part: null, offset: { y: -0.37, z: 0.51 } },
      color: DINGHY_SPARS,
    },
    {
      id: "rudder-blade",
      size: [0.049, 0.72, 0.29],
      on: {
        part: null,
        offset: {
          y: -0.21,
          z: { operator: "-", left: scaled(-0.5, length), right: 0.08 },
        },
      },
      color: DINGHY_SPARS,
    },
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dinghy",
    name: "two-person sailing dinghy",
    draw: {
      family: "dinghy",
      units: DINGHY_UNITS,
      seed,
      fixed: params,
      bands: DINGHY_BANDS,
      limits: { mass: MASS_LIMIT },
      laws: {
        boom: { operator: "*", left: 0.64, right: { dimension: "length" } },
        luff: {
          type: "section-side",
          section: "triangle",
          area: "mainArea",
          other: "boom",
        },
      },
    },
    parts: [
      declareHullWall<Dimension>("shell", DINGHY_PAINT, [
        stern,
        section(scaled(-0.3, length), scaled(0.5, beam), -0.2),
        section(scaled(0.17, length), scaled(0.5, beam), -0.2),
        section(scaled(0.38, length), scaled(0.32, beam), -0.125),
        bow,
      ]),
      ...(
        [
          ["transom", stern, PLANK],
          ["stem", bow, -PLANK],
        ] as const
      ).map(
        ([
          part,
          { z, outer },
          inward,
        ]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: part,
          shape: {
            type: "loft",
            outer: [
              around<Dimension>(z, outer),
              around<Dimension>({ operator: "+", left: z, right: inward }, outer),
            ],
          },
          color: DINGHY_PAINT,
        }),
      ),
      ...boxes.parts,
      {
        id: "mast",
        shape: {
          type: "strut",
          radius: 0.045,
          from: {
            part: null,
            offset: { y: DINGHY_FLOOR, z: scaled(0.25, length) },
          },
          to: {
            ...tack,
            reach: { y: { operator: "+", left: luff, right: 0.08 } },
          },
        },
        color: DINGHY_SPARS,
      },
      {
        id: "boom-beam",
        shape: {
          type: "strut",
          radius: 0.036,
          from: tack,
          to: { ...tack, reach: { z: scaled(-1, boom) } },
        },
        color: DINGHY_SPARS,
      },
      {
        id: "leech",
        envelope: true,
        shape: {
          type: "strut",
          radius: 0.006,
          from: rigged(boom, 0),
          to: rigged(0, luff),
        },
      },
      sail("sail-lower", "#f8f5ec", [
        tack,
        rigged(boom, 0),
        seamed,
        rigged(0, scaled(seam, luff)),
      ]),
      sail("sail-upper", "#cc3d44", [
        rigged(0, scaled(seam, luff)),
        seamed,
        rigged(0, luff),
      ]),
      {
        id: "sheet-block",
        shape: { type: "sphere", radius: 0.049 },
        color: DINGHY_SPARS,
      },
      {
        id: "tiller",
        shape: { type: "strut", radius: 0.021, from: pivot, to: tiller },
        color: DINGHY_SPARS,
      },
      {
        id: "tiller-extension",
        shape: {
          type: "strut",
          radius: 0.017,
          from: tiller,
          to: { ...tiller, reach: { z: DINGHY_EXTENSION } },
        },
        color: "#30353b",
      },
    ],
    connections: [
      ...boxes.connections,
      {
        parent: { part: null, offset: sheet.block },
        child: { part: "sheet-block" },
      },
    ],
    joints: [
      {
        id: "boom",
        kind: "hinge",
        at: {
          ...tack,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        reverse: 65,
        travel: 65,
        carries: ["boom-beam", "sail-lower", "sail-upper"],
      },
      // The sheet's tail swings and lifts about the block, wherever the hand
      // leads it.
      {
        id: "sheetSwing",
        kind: "wheel",
        at: { part: "sheet-block", ...FORWARD },
        travel: 180,
        carries: [],
      },
      {
        id: "sheetLift",
        kind: "hinge",
        at: { part: "sheet-block", ...LIFTING },
        reverse: 60,
        travel: 40,
        carries: [],
        rides: "sheetSwing",
      },
      {
        id: "rudder",
        kind: "hinge",
        at: { ...pivot, ...FORWARD },
        reverse: 40,
        travel: 40,
        carries: ["rudder-blade", "tiller"],
      },
      // A universal joint at the tiller's end carries the extension.
      {
        id: "extensionSwing",
        kind: "wheel",
        at: { part: "tiller", align: { y: "max" }, ...FORWARD },
        travel: 120,
        carries: [],
      },
      {
        id: "extensionLift",
        kind: "hinge",
        at: { part: "tiller", align: { y: "max" }, ...LIFTING },
        reverse: 20,
        travel: 90,
        carries: ["tiller-extension"],
        rides: "extensionSwing",
      },
    ],
    sites: [
      ...(
        [
          ["helmDeck", -0.3],
          ["crewDeck", 0.34],
        ] as const
      ).map(
        ([stand, z]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: stand,
          kind: "surface",
          at: { part: null, offset: { y: DINGHY_FLOOR, z } },
          width: scaled(0.78, beam),
          depth: 0.76,
        }),
      ),
      {
        id: "clew",
        kind: "socket",
        at: { part: "boom-beam", align: { y: "max" }, ...UPRIGHT },
      },
      { id: "sheetBlock", kind: "socket", at: { part: "sheet-block" } },
      {
        id: "mainSheet",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: sheet.hand,
          // Along the tail from the block to the hand, the palm toward the stern.
          facing: {
            out: {
              x: 0,
              y: sheet.hand.z - sheet.block.z,
              z: sheet.block.y - sheet.hand.y,
            },
            along: {
              x: 0,
              y: sheet.hand.y - sheet.block.y,
              z: sheet.hand.z - sheet.block.z,
            },
          },
        },
        grip: "power",
        aperture: 0.018,
        // A hand takes the rope tail anywhere along its free run.
        length: 0.6,
        rides: "sheetLift",
      },
      {
        id: "tillerEnd",
        kind: "socket",
        at: { part: "tiller", align: { y: "max" }, ...UPRIGHT },
      },
      {
        id: "tiller",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tiller-extension",
          // Six tenths of the way to the tip.
          offset: { z: 0.1 * DINGHY_EXTENSION },
          ...FORWARD,
        },
        grip: "power",
        aperture: 0.025,
        length: 0.5,
      },
    ],
    lines: [
      {
        id: "main-sheet-return",
        from: { part: "boom-beam", contact: "clew" },
        to: { part: "sheet-block", contact: "sheetBlock" },
        radius: 0.008,
        color: "#d7be77",
      },
      {
        id: "main-sheet-tail",
        from: { part: "sheet-block", contact: "sheetBlock" },
        to: { part: null, contact: "mainSheet", overhang: 0.08 },
        radius: 0.008,
        color: "#d7be77",
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
