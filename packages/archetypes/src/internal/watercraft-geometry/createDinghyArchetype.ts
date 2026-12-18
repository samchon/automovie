import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDinghy } from "../../vehicles/water/AutoMovieArchetypeDinghy";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { DINGHY_BANDS } from "./DINGHY_BANDS";
import { DINGHY_DECK } from "./DINGHY_DECK";
import { DINGHY_EXTENSION } from "./DINGHY_EXTENSION";
import { DINGHY_FLOOR } from "./DINGHY_FLOOR";
import { DINGHY_MAIN_AREA } from "./DINGHY_MAIN_AREA";
import { DINGHY_PAINT } from "./DINGHY_PAINT";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import { DINGHY_UNITS } from "./DINGHY_UNITS";
import type { IHullSection } from "./IHullSection";
import { around } from "./around";
import { declareHullWall } from "./declareHullWall";

/** The hull's thickness, metres. */
const PLANK: number = 0.017;

/** The boom's share of the hull's length, as it was drawn. */
const BOOM: IAutoMovieModelLaw<"length"> = {
  terms: [{ factor: 0.64, powers: { length: 1 } }],
};

/** The luff of a triangular sail of the stated area over the boom. */
const LUFF: IAutoMovieModelLaw<"boom"> = {
  terms: [{ factor: 2 * DINGHY_MAIN_AREA, powers: { boom: -1 } }],
};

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

/** A two-person sailing dinghy with an open footwell. */
export function createDinghyArchetype(
  params: AutoMovieArchetypeDinghy.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDinghy.Affordance,
  AutoMovieArchetypeDinghy.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "dinghy",
    units: DINGHY_UNITS,
    seed,
    fixed: params,
    bands: DINGHY_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareDinghy(dimensions.value, params.id));
}

function declareDinghy(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeDinghy.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDinghy.Affordance,
  AutoMovieArchetypeDinghy.Dimension
> {
  const { length, beam, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDinghy.Dimension, number>
  >;
  const rim: number = 0.31;
  // Station, half-beam at the rim and keel.
  const section = (z: number, half: number, keel: number): IHullSection => ({
    z,
    outer: [
      [half, rim],
      [sumArchetypeTerms([0.76, half]), keel + 0.06],
      [sumArchetypeTerms([0.44, half]), keel],
    ],
    inner: [
      [sumArchetypeTerms([0.94, half]), rim],
      [sumArchetypeTerms([0.94 * 0.76, half]), keel + 0.06 + PLANK],
      [sumArchetypeTerms([0.94 * 0.44, half]), keel + PLANK],
    ],
  });
  const stern: IHullSection = section(
    sumArchetypeTerms([-0.5, length]),
    sumArchetypeTerms([0.39, beam]),
    -0.1,
  );
  const bow: IHullSection = section(sumArchetypeTerms([0.5, length]), 0.02, 0.12);

  // The gooseneck, where the boom and the sail's foot meet the mast.
  const tack: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: 1.18, z: sumArchetypeTerms([0.25, length]) },
  };
  const boom: number = AutoMovieCoreModelCompiler.derive(BOOM, { length });
  // The sail is a triangle of the boom and the luff: twice its area over the boom.
  const luff: number = AutoMovieCoreModelCompiler.derive(LUFF, { boom });
  // The share of the sail's height its coloured head starts at.
  const seam: number = 0.29;
  // Each sail panel lies in the gooseneck's frame, `[aft, up]` from the tack.
  const sail = (
    part: string,
    color: string,
    corners: readonly (readonly [number, number])[],
  ): IAutoMovieModelElement => ({
    id: part,
    shape: {
      type: "loft",
      outer: [-0.006, 0.006].map((x) =>
        corners.map(([aft, up]) => ({ x, y: up, z: sumArchetypeTerms([-1, aft]) })),
      ),
    },
    color,
  });
  const sheet = { block: { y: DINGHY_FLOOR + 0.11, z: -0.05 }, hand: { y: 0.7, z: 0.45 } };
  const pivot: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: 0.32, z: sumArchetypeTerms([-0.5, length]) },
  };
  const tiller: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: 0.42, z: -0.95 },
  };
  const boxes = declareBoxes([
    {
      id: "cockpit",
      size: [sumArchetypeTerms([0.78, beam]), 0.055, sumArchetypeTerms([0.62, length])],
      on: {
        part: null,
        offset: { y: DINGHY_FLOOR, z: sumArchetypeTerms([-0.11, length]) },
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
        offset: { y: -0.21, z: sumArchetypeTerms([-0.5, length], [-0.08]) },
      },
      color: DINGHY_SPARS,
    },
  ]);
  return {
    id,
    name: "two-person sailing dinghy",
    dimensions,
    parts: [
      declareHullWall("shell", DINGHY_PAINT, [
        stern,
        section(sumArchetypeTerms([-0.3, length]), sumArchetypeTerms([0.5, beam]), -0.2),
        section(sumArchetypeTerms([0.17, length]), sumArchetypeTerms([0.5, beam]), -0.2),
        section(
          sumArchetypeTerms([0.38, length]),
          sumArchetypeTerms([0.32, beam]),
          -0.125,
        ),
        bow,
      ]),
      ...(
        [
          ["transom", stern, PLANK],
          ["stem", bow, -PLANK],
        ] as const
      ).map(
        ([part, { z, outer }, inward]): IAutoMovieModelElement => ({
          id: part,
          shape: {
            type: "loft",
            outer: [
              around(z, outer),
              around(sumArchetypeTerms([1, z], [inward]), outer),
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
            offset: { y: DINGHY_FLOOR, z: sumArchetypeTerms([0.25, length]) },
          },
          to: { ...tack, reach: { y: sumArchetypeTerms([1, luff], [0.08]) } },
        },
        color: DINGHY_SPARS,
      },
      {
        id: "boom-beam",
        shape: {
          type: "strut",
          radius: 0.036,
          from: tack,
          to: { ...tack, reach: { z: sumArchetypeTerms([-1, boom]) } },
        },
        color: DINGHY_SPARS,
      },
      sail("sail-lower", "#f8f5ec", [
        [0, 0],
        [boom, 0],
        [sumArchetypeTerms([1 - seam, boom]), sumArchetypeTerms([seam, luff])],
        [0, sumArchetypeTerms([seam, luff])],
      ]),
      sail("sail-upper", "#cc3d44", [
        [0, sumArchetypeTerms([seam, luff])],
        [sumArchetypeTerms([1 - seam, boom]), sumArchetypeTerms([seam, luff])],
        [0, luff],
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
      { parent: tack, child: { part: "sail-lower" } },
      { parent: tack, child: { part: "sail-upper" } },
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
        ([stand, z]): IAutoMovieModelSite<AutoMovieArchetypeDinghy.Affordance> => ({
          id: stand,
          kind: "surface",
          at: { part: null, offset: { y: DINGHY_FLOOR, z } },
          width: sumArchetypeTerms([0.78, beam]),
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
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
