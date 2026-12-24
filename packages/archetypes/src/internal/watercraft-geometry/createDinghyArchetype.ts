import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import { declareDinghyHull } from "./declareDinghyHull";
import { drawDinghy } from "./drawDinghy";

type Affordance = AutoMovieArchetypeDinghy.Affordance;
type Dimension = AutoMovieArchetypeDinghy.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type DinghyAnchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;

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

/** The mainsheet's block over the cockpit floor and the hand that leads its tail, metres. */
const SHEET = {
  block: { up: 0.11, z: -0.05 },
  hand: { up: 0.68, z: 0.45 },
} as const;

/** A two-person sailing dinghy with an open footwell. */
export function createDinghyArchetype(
  params: AutoMovieArchetypeDinghy.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const length: Expr = own("length");
  const boom: Expr = own("boom");
  const luff: Expr = own("luff");
  const rim: Expr = own("rim");
  const floor: Expr = own("floorHeight");
  const mast: Expr = own("mastAhead");
  const stern: Expr = scaled(-0.5, length);
  const jib: boolean = params.jib !== "none";

  // The gooseneck, where the boom and the sail's foot meet the mast.
  const tack: DinghyAnchor = {
    part: null,
    offset: { y: own("gooseneck"), z: mast },
  };
  // The share of the sail's height its coloured head starts at.
  const seam: number = 0.29;
  // Aft of and above the gooseneck.
  const rigged = (aft: Expr, up: Expr): DinghyAnchor => ({
    ...tack,
    reach: { y: up, z: scaled(-1, aft) },
  });
  // Where the stays meet the mast, a share of the sail's height up it.
  const hounds: DinghyAnchor = rigged(0, scaled(0.6, luff));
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
  const block: DinghyAnchor = {
    part: null,
    offset: { y: sum(floor, SHEET.block.up), z: SHEET.block.z },
  };
  const pivot: DinghyAnchor = { part: null, offset: { y: rim, z: stern } };
  // The rudder hangs astern of its pivot, clear of the transom at full turn.
  const behind = (up: Expr, back: number): DinghyAnchor => ({
    part: null,
    offset: {
      y: up,
      z: difference(stern, sum(own("rudderGap"), back)),
    },
  });
  // The tiller runs from the rudder's head over the transom to its end.
  const tiller: DinghyAnchor = {
    part: null,
    offset: { y: sum(rim, 0.11), z: sum(stern, own("tillerLength")) },
  };
  const hull = declareDinghyHull();
  const boxes = declareBoxes<Dimension>([
    {
      id: "rudder-blade",
      size: [
        own("rudderThickness"),
        sum(own("rudderDepth"), 0.1),
        own("rudderChord"),
      ],
      on: behind(scaled(-1, own("rudderDepth")), 0),
      by: { y: "min", z: "max" },
      color: DINGHY_SPARS,
    },
    {
      id: "rudder-head",
      size: [own("rudderThickness"), rim, 0.1],
      on: behind(0.07, 0),
      by: { y: "min", z: "max" },
      color: DINGHY_SPARS,
    },
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dinghy",
    name: "two-person sailing dinghy",
    draw: drawDinghy(params, seed),
    parts: [
      ...hull.parts,
      ...boxes.parts,
      // Pins on the transom, which the rudder turns about.
      ...([0.08, 0.24] as const).map(
        (up, order): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `rudder-pin-${order}`,
          shape: {
            type: "strut",
            radius: 0.008,
            from: { part: null, offset: { y: up, z: stern } },
            to: behind(up, 0.01),
          },
          color: DINGHY_SPARS,
        }),
      ),
      {
        // Stepped on the bottom inside the hull.
        id: "mast",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("mastDiameter")),
          from: {
            part: "keel-fore",
            cast: {
              from: { part: null, offset: { y: floor, z: mast } },
              toward: { x: 0, y: -1, z: 0 },
            },
          },
          to: rigged(0, sum(luff, 0.08)),
        },
        color: DINGHY_SPARS,
      },
      {
        id: "boom-beam",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("boomDiameter")),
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
        // From the stem to the mast.
        id: "forestay",
        shape: {
          type: "strut",
          radius: 0.003,
          from: { part: "stem", align: { y: "max", z: "center" } },
          to: hounds,
        },
        color: DINGHY_SPARS,
      },
      ...(["left", "right"] as const).map(
        (side): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          // From the hull's side abaft the mast.
          id: `shroud-${side}`,
          shape: {
            type: "strut",
            radius: 0.003,
            from: {
              part: `shell-${side}`,
              cast: {
                from: {
                  part: null,
                  offset: { y: difference(rim, 0.03), z: difference(mast, 0.15) },
                },
                toward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
              },
            },
            to: hounds,
          },
          color: DINGHY_SPARS,
        }),
      ),
      ...(jib
        ? [
            sail("jib", "#f8f5ec", [
              { part: "forestay", station: { at: 0.06 } },
              { part: "forestay", station: { at: 0.9 } },
              {
                part: null,
                offset: {
                  y: own("jibClewHeight"),
                  z: sum(mast, own("jibClewAhead")),
                },
              },
            ]),
          ]
        : []),
      {
        id: "sheet-block",
        shape: { type: "sphere", radius: 0.049 },
        color: DINGHY_SPARS,
      },
      {
        // The block's post on the floor.
        id: "sheet-post",
        shape: {
          type: "strut",
          radius: 0.012,
          from: { part: null, offset: { y: floor, z: SHEET.block.z } },
          to: block,
        },
        color: DINGHY_SPARS,
      },
      {
        id: "tiller",
        shape: {
          type: "strut",
          radius: 0.021,
          from: behind(sum(rim, 0.045), 0.05),
          to: tiller,
        },
        color: DINGHY_SPARS,
      },
      {
        id: "tiller-extension",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("gripDiameter")),
          from: tiller,
          to: { ...tiller, reach: { z: own("extension") } },
        },
        color: "#30353b",
      },
    ],
    connections: [
      ...hull.connections,
      ...boxes.connections,
      { parent: block, child: { part: "sheet-block" } },
    ],
    joints: [
      {
        id: "boom",
        kind: "hinge",
        at: {
          ...tack,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        reverse: own("boomSwing"),
        travel: own("boomSwing"),
        carries: ["boom-beam", "sail-lower", "sail-upper"],
      },
      ...(jib
        ? [
            {
              // About the forestay, which the jib is hanked to.
              id: "jib" as const,
              kind: "hinge" as const,
              at: { part: "forestay" },
              reverse: own("jibSwing"),
              travel: own("jibSwing"),
              carries: ["jib"],
            },
          ]
        : []),
      {
        // Up through its case until its foot is level with the bottom.
        id: "daggerboard",
        kind: "slider",
        at: {
          part: "daggerboard",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: own("boardDepth"),
        carries: ["daggerboard"],
        rides: null,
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
        reverse: own("rudderTurn"),
        travel: own("rudderTurn"),
        carries: ["rudder-blade", "rudder-head", "tiller"],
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
    relations: [
      {
        type: "apart",
        things: ["rudder-blade", "rudder-head"],
        from: ["transom", "shell-left", "shell-right"],
      },
      {
        type: "apart",
        things: ["daggerboard"],
        from: [
          "shell-left", "shell-right", "keel-fore", "keel-aft",
          "trunk-left", "trunk-right", "trunk-fore", "trunk-aft", "cockpit",
        ],
      },
      {
        type: "apart",
        things: ["boom-beam", "sail-lower"],
        from: ["shroud-left", "shroud-right"],
      },
      ...(jib
        ? [{ type: "apart" as const, things: ["jib"], from: ["mast"] }]
        : []),
    ],
    sites: touching([
      ...(
        [
          ["helmDeck", scaled(-1, own("helmDeckAstern"))],
          ["crewDeck", own("crewDeckAhead")],
        ] as const
      ).map(
        ([stand, z]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: stand,
          kind: "surface",
          at: { part: null, offset: { y: floor, z } },
          width: {
            operator: "*",
            left: quantity<Dimension>("floorWidth"),
            right: own("beam"),
          },
          depth: own("deckDepth"),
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
          offset: { y: sum(floor, SHEET.hand.up), z: SHEET.hand.z },
          // Along the tail from the block to the hand, the palm toward the stern.
          facing: {
            out: {
              x: 0,
              y: SHEET.hand.z - SHEET.block.z,
              z: SHEET.block.up - SHEET.hand.up,
            },
            along: {
              x: 0,
              y: SHEET.hand.up - SHEET.block.up,
              z: SHEET.hand.z - SHEET.block.z,
            },
          },
        },
        grip: "power",
        aperture: own("sheetDiameter"),
        // A hand takes the rope tail anywhere along its free run.
        length: own("sheetTail"),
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
          offset: { z: scaled(0.1, own("extension")) },
          ...FORWARD,
        },
        grip: "power",
        aperture: own("gripDiameter"),
        length: scaled(2 / 3, own("extension")),
      },
    ]),
    lines: [
      {
        id: "main-sheet-return",
        from: { part: "boom-beam", contact: "clew" },
        to: { part: "sheet-block", contact: "sheetBlock" },
        radius: scaled(0.5, own("sheetDiameter")),
        color: "#d7be77",
      },
      {
        id: "main-sheet-tail",
        from: { part: "sheet-block", contact: "sheetBlock" },
        to: { part: null, contact: "mainSheet", overhang: 0.08 },
        radius: scaled(0.5, own("sheetDiameter")),
        color: "#d7be77",
      },
    ],
    physics: {
      mass: own("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
