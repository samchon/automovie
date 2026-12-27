import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BOAT_DRESS } from "../vehicle-detail/BOAT_DRESS";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DINGHY_BUILD } from "./DINGHY_BUILD";
import { DINGHY_COLORS } from "./DINGHY_COLORS";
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

/** A two-person sailing dinghy with an open footwell. */
export function createDinghyArchetype(
  { detail, ...params }: AutoMovieArchetypeDinghy.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...DINGHY_COLORS, ...params.colors };
  const form = { ...DINGHY_BUILD, ...params.build };
  const { extension, rig, rudder, sheet, tiller: helm } = form;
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
  const { seam } = rig;
  // Aft of and above the gooseneck.
  const rigged = (aft: Expr, up: Expr): DinghyAnchor => ({
    ...tack,
    reach: { y: up, z: scaled(-1, aft) },
  });
  // Where the stays meet the mast.
  const hounds: DinghyAnchor = rigged(0, scaled(rig.hounds, luff));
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
      outer: [-rig.cloth / 2, rig.cloth / 2].map((x) =>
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
    offset: { y: sum(floor, sheet.up), z: sheet.ahead },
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
    offset: { y: sum(rim, helm.tip), z: sum(stern, own("tillerLength")) },
  };
  const hull = declareDinghyHull(form, colors);
  const boxes = declareBoxes<Dimension>([
    {
      id: "rudder-blade",
      size: [
        own("rudderThickness"),
        sum(own("rudderDepth"), rudder.over),
        own("rudderChord"),
      ],
      on: behind(scaled(-1, own("rudderDepth")), 0),
      by: { y: "min", z: "max" },
      color: colors.spars,
    },
    {
      id: "rudder-head",
      size: [own("rudderThickness"), rim, rudder.deep],
      on: behind(rudder.low, 0),
      by: { y: "min", z: "max" },
      color: colors.spars,
    },
  ]);
  /** The mainsail's two panels bellied to one side, each through three heights. */
  const cloth = (
    from: number,
    to: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>["form"] =>
    Sketch.loft<Dimension>([0, 0.5, 1].map((share) => {
      const up = from + share * (to - from);
      // The free edge runs straight from the clew to the head.
      const chord: Expr = scaled(1 - up, boom);
      return Sketch.section<Dimension>(sum(own("gooseneck"), scaled(up, luff)), BELLY.map((
        [aft, out, face, corner],
      ) => ({
        point: [
          sum(scaled(out, chord), 0.5 * face * rig.cloth),
          difference(mast, scaled(aft, chord)),
        ],
        ...(corner ? { corner } : {}),
      })));
    }));
  return dressModel<Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "dinghy",
    name: "two-person sailing dinghy",
    draw: drawDinghy(params, form, seed),
    parts: [
      ...hull.parts,
      ...boxes.parts,
      // Pins on the transom, which the rudder turns about.
      ...rudder.pins.map(
        (up, order): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `rudder-pin-${order}`,
          shape: {
            type: "strut",
            radius: rudder.pin / 2,
            from: { part: null, offset: { y: up, z: stern } },
            to: behind(up, rudder.lap),
          },
          color: colors.spars,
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
          to: rigged(0, sum(luff, rig.over)),
        },
        color: colors.spars,
      },
      {
        id: "boom-beam",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("boomDiameter")),
          from: tack,
          to: { ...tack, reach: { z: scaled(-1, boom) } },
        },
        color: colors.spars,
      },
      {
        id: "leech",
        envelope: true,
        shape: {
          type: "strut",
          radius: rig.cloth / 2,
          from: rigged(boom, 0),
          to: rigged(0, luff),
        },
      },
      sail("sail-lower", colors.sail, [
        tack,
        rigged(boom, 0),
        seamed,
        rigged(0, scaled(seam, luff)),
      ]),
      sail("sail-upper", colors.head, [
        rigged(0, scaled(seam, luff)),
        seamed,
        rigged(0, luff),
      ]),
      {
        // From the stem to the mast.
        id: "forestay",
        shape: {
          type: "strut",
          radius: rig.stay / 2,
          from: { part: "stem", align: { y: "max", z: "center" } },
          to: hounds,
        },
        color: colors.spars,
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
            radius: rig.stay / 2,
            from: {
              part: `shell-${side}`,
              cast: {
                from: {
                  part: null,
                  offset: { y: difference(rim, rig.under), z: difference(mast, rig.abaft) },
                },
                toward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
              },
            },
            to: hounds,
          },
          color: colors.spars,
        }),
      ),
      ...(jib
        ? [
            sail("jib", colors.sail, [
              { part: "forestay", station: { at: rig.jib[0] } },
              { part: "forestay", station: { at: rig.jib[1] } },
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
        shape: { type: "sphere", radius: sheet.block / 2 },
        color: colors.spars,
      },
      {
        // The block's post on the floor.
        id: "sheet-post",
        shape: {
          type: "strut",
          radius: sheet.post / 2,
          from: { part: null, offset: { y: floor, z: sheet.ahead } },
          to: block,
        },
        color: colors.spars,
      },
      {
        id: "tiller",
        shape: {
          type: "strut",
          radius: helm.thick / 2,
          from: behind(sum(rim, helm.root), helm.lap),
          to: tiller,
        },
        color: colors.spars,
      },
      {
        id: "tiller-extension",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("gripDiameter")),
          from: tiller,
          to: { ...tiller, reach: { z: own("extension") } },
        },
        color: colors.grip,
      },
    ],
    fits: [
      ...hull.fits,
      {
        parts: ["rudder-blade", "rudder-head"],
        depth: scaled(0.5, own("rudderThickness")),
      },
      {
        parts: [
          "rudder-blade",
          "rudder-head",
          ...rudder.pins.map((_, order) => `rudder-pin-${order}`),
        ],
        depth: Math.max(rudder.lap, rudder.pin / 2),
      },
      {
        parts: ["rudder-head", "tiller"],
        depth: Math.max(helm.lap, helm.thick / 2),
      },
      {
        parts: ["tiller", "tiller-extension"],
        depth: {
          operator: "max",
          left: helm.thick / 2,
          right: scaled(0.5, own("gripDiameter")),
        },
      },
      {
        parts: [
          "mast",
          "boom-beam",
          "sail-lower",
          "sail-upper",
          "forestay",
          "shroud-left",
          "shroud-right",
        ],
        depth: {
          operator: "max",
          left: scaled(0.5, own("mastDiameter")),
          right: scaled(0.5, own("boomDiameter")),
        },
      },
      {
        parts: [
          "stem",
          "forestay",
          "shell-left",
          "shroud-left",
          "shell-right",
          "shroud-right",
        ],
        depth: rig.stay / 2,
      },
      ...(jib
        ? [
            {
              parts: ["forestay", "jib"],
              depth: Math.max(rig.stay, rig.cloth) / 2,
            },
          ]
        : []),
      {
        parts: ["sheet-post", "sheet-block"],
        depth: Math.max(sheet.block, sheet.post) / 2,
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
        kind: "hinge",
        at: { part: "sheet-block", ...FORWARD },
        travel: sheet.swing,
        reverse: sheet.swing,
        carries: [],
      },
      {
        id: "sheetLift",
        kind: "hinge",
        at: { part: "sheet-block", ...LIFTING },
        reverse: sheet.lower,
        travel: sheet.raise,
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
        kind: "hinge",
        at: { part: "tiller", align: { y: "max" }, ...FORWARD },
        travel: extension.swing,
        reverse: extension.swing,
        carries: [],
      },
      {
        id: "extensionLift",
        kind: "hinge",
        at: { part: "tiller", align: { y: "max" }, ...LIFTING },
        reverse: extension.lower,
        travel: extension.raise,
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
      {
        type: "apart",
        things: ["boom-beam"],
        from: ["daggerboard"],
      },
      ...(jib
        ? [{ type: "apart" as const, things: ["jib"], from: ["mast"] }]
        : []),
    ],
    sites: touching([
      ...(
        [
          ["helmTop", scaled(-1, own("helmDeckAstern"))],
          ["crewTop", own("crewDeckAhead")],
        ] as const
      ).map(
        ([stand, z]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: stand,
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
        at: { part: "boom-beam", align: { y: "max" }, ...UPRIGHT },
      },
      { id: "sheetBlock", at: { part: "sheet-block" } },
      {
        id: "mainSheet",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(floor, sheet.handUp), z: sheet.handAhead },
          // Along the tail from the block to the hand, the palm toward the stern.
          facing: {
            out: {
              x: 0,
              y: sheet.handAhead - sheet.ahead,
              z: sheet.up - sheet.handUp,
            },
            along: {
              x: 0,
              y: sheet.handUp - sheet.up,
              z: sheet.handAhead - sheet.ahead,
            },
          },
        },
        aperture: own("sheetDiameter"),
        // A hand takes the rope tail anywhere along its free run.
        length: own("sheetTail"),
        rides: "sheetLift",
      },
      {
        id: "tillerEnd",
        at: { part: "tiller", align: { y: "max" }, ...UPRIGHT },
      },
      {
        id: "tiller",
        symmetry: "round",
        at: {
          part: "tiller-extension",
          offset: { z: scaled(extension.grip - 0.5, own("extension")) },
          ...FORWARD,
        },
        aperture: own("gripDiameter"),
        length: scaled(extension.hold, own("extension")),
      },
    ]),
    lines: [
      {
        id: "main-sheet-return",
        from: { part: "boom-beam", contact: "clew" },
        to: { part: "sheet-block", contact: "sheetBlock" },
        radius: scaled(0.5, own("sheetDiameter")),
        color: colors.rope,
      },
      {
        id: "main-sheet-tail",
        from: { part: "sheet-block", contact: "sheetBlock" },
        to: { part: null, contact: "mainSheet", overhang: sheet.spare },
        radius: scaled(0.5, own("sheetDiameter")),
        color: colors.rope,
      },
    ],
    physics: {
      mass: own("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  }, detail, BOAT_DRESS.dinghy, () => [
    ...hull.drawings(),
    { part: "sail-lower", form: cloth(0, seam) },
    { part: "sail-upper", form: cloth(seam, HEAD) },
  ]);
}

/** Where the sail ends, short of its point, as a share of its luff. */
const HEAD: number = 0.98;

/**
 * A sail's section from its luff to its free edge and back on the other face: how far aft and
 * how far out in shares of its chord, the face, and whether the outline turns there. The belly
 * is a design choice.
 */
const BELLY: readonly (readonly [aft: number, out: number, face: 1 | -1, corner?: true])[] = [
  [0, 0, 1, true],
  [0.2, 0.05, 1],
  [0.42, 0.07, 1],
  [0.7, 0.045, 1],
  [1, 0, 1, true],
  [1, 0, -1, true],
  [0.7, 0.045, -1],
  [0.42, 0.07, -1],
  [0.2, 0.05, -1],
  [0, 0, -1, true],
];
