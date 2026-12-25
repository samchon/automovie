import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import type { ISiegeEngineProps } from "./ISiegeEngineProps";
import { SIEGE_ENGINE_COLORS } from "./SIEGE_ENGINE_COLORS";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A lever-arm stone thrower on its base, its long arm level toward `+Z`.
 *
 * The arm turns on an axle across the posts; a box may hang from its short end. The open cradle lies on the long end with its slings folded, or
 * hangs beyond it on slings that swing free about the tip, from which a hook
 * stands out. The release pin slides along a trestle joined to the base, and the
 * windlass passes through the posts.
 *
 * While the pin is home its rod holds the cocked arm, and the windlass winds the
 * arm by its ropes. Drawn by half its thickness, the pin frees the arm, whose
 * ropes are then off the windlass.
 *
 * @reference [Hansen 1992, Experimental Reconstruction of a Medieval Trebuchet](https://linnamuuseum.ee/JaanMarss/juhendid/Mehaanilised_kaugrelvad_keskajal/andmebaas/Middelaldercentret/Peter%20Vemming%20Hansen/acta.html):
 *   the axles in bearings, the separate firing catch and the loading tackle. Its
 *   net pouch is an open cradle here.
 */
export function declareSiegeEngine(
  props: ISiegeEngineProps,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  Dimension
> {
  const { kind, boxed, slung, hasReverse, location, id } = props;
  const long: Quantity = dim("armLength");
  const short: Quantity = dim("shortArm");
  const axle: Quantity = dim("axleHeight");
  const width: Quantity = dim("frameWidth");
  const cocked: Quantity = dim("cocked");
  const reach: Quantity = dim("reach");
  const winchRadius: Quantity = dim("winchRadius");
  const winchRatio: Quantity = dim("winchRatio");
  const post: Quantity = dim("post");
  const beam: Quantity = dim("beam");
  const box: Quantity = dim("boxSide");
  const winch: Quantity = dim("winchHeight");
  const pinLength: Quantity = dim("pinLength");
  const pinDiameter: Quantity = dim("pinDiameter");
  const pinTravel: Quantity = dim("pinTravel");
  const { wood, iron, cord } = { ...SIEGE_ENGINE_COLORS, ...props.colors };
  const butt: Quantity = scaled(0.5, dim("buttDiameter"));
  const radius: Quantity = scaled(0.5, dim("tipDiameter"));
  const shaft: Quantity = scaled(0.5, dim("axleDiameter"));
  const section: Quantity = dim("pouchWidth");
  const board: Quantity = dim("pouchWall");
  const wall: Quantity = dim("pouchDepth");
  const stock: Quantity = scaled(0.5, pinDiameter);
  const guide: Quantity = sum(pinLength, pinTravel);
  const halfBeam: Quantity = scaled(0.5, beam);
  const rail: Quantity = difference(halfBeam, stock);
  /** The arm wound down to its catch, and the pin while its rod holds. */
  const down: Quantity = hasReverse ? scaled(-1, cocked) : 0;
  const home = {
    coordinate: { of: "pin" },
    range: { least: 0, most: stock },
  } as const;
  const cradle: string[] = ["pouch", "pouch-left", "pouch-right", "pouch-back"];
  const sides = [
    { side: "left", sign: 1, end: "max" },
    { side: "right", sign: -1, end: "min" },
  ] as const;

  return {
    type: "model",
    location,
    id: id ?? kind,
    name: kind,
    draw,
    parts: [
      {
        id: "base",
        color: wood,
        shape: { type: "box", width, height: beam, depth: long },
      },
      ...sides.map(
        ({
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `post-${side}`,
          color: wood,
          shape: { type: "box", width: post, height: axle, depth: post },
        }),
      ),
      {
        id: "arm",
        color: wood,
        mass: dim("armMass"),
        shape: {
          type: "loft",
          outer: [
            { y: scaled(-1, short), radius: butt, segments: 16 },
            { y: 0, radius: butt, segments: 16 },
            { y: long, radius, segments: 16 },
          ],
        },
      },
      ...(boxed
        ? ([
            {
              id: "counterweight",
              color: iron,
              mass: dim("counterweight"),
              shape: { type: "box", width: box, height: box, depth: box },
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            Dimension
          >[])
        : []),
      {
        id: "axle",
        color: wood,
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "post-right", align: { x: "min", y: "max" } },
          to: { part: "post-left", align: { x: "max", y: "max" } },
        },
      },
      ...(boxed
        ? ([
            {
              id: "counterweight-axle",
              color: iron,
              shape: {
                type: "strut",
                radius: shaft,
                from: {
                  part: "counterweight",
                  align: { x: "min", y: "max" },
                },
                to: {
                  part: "counterweight",
                  align: { x: "max", y: "max" },
                },
              },
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            Dimension
          >[])
        : []),
      {
        id: "pouch",
        color: cord,
        shape: { type: "box", width: section, height: board, depth: section },
      },
      ...sides.map(
        ({
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `pouch-${side}`,
          color: cord,
          shape: { type: "box", width: board, height: wall, depth: section },
        }),
      ),
      {
        id: "pouch-back",
        color: cord,
        shape: {
          type: "box",
          width: difference(section, scaled(2, board)),
          height: wall,
          depth: board,
        },
      },
      ...sides.map(
        ({
          sign,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `release-bed-${sign}`,
          color: wood,
          shape: {
            type: "box",
            width: sum(halfBeam, stock),
            height: pinDiameter,
            depth: guide,
          },
        }),
      ),
      {
        id: "release-carriage",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: {
            part: "base",
            align: { y: "max" },
            offset: { x: scaled(-0.5, beam), z: long },
          },
          to: {
            part: "base",
            align: { y: "max" },
            offset: { x: halfBeam, z: long },
          },
        },
      },
      {
        id: "release-pin",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: {
            part: "release-carriage",
            axes: "model",
            offset: { z: scaled(-0.5, pinLength) },
          },
          to: {
            part: "release-carriage",
            axes: "model",
            offset: { z: scaled(0.5, pinLength) },
          },
        },
      },
      {
        id: "release-link",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: "release-carriage", axes: "model" },
          // The long end where the cocked arm is caught.
          to: {
            part: null,
            offset: { y: axle },
            turn: { x: cocked },
            reach: { z: long },
          },
        },
      },
      ...sides.map(
        ({
          sign,
          end,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `release-guide-${sign}`,
          color: iron,
          shape: {
            type: "strut",
            radius: stock,
            from: {
              part: `release-bed-${sign}`,
              align: { x: end, y: "max", z: "min" },
              offset: { x: scaled(-sign, stock), y: stock },
            },
            to: {
              part: `release-bed-${sign}`,
              align: { x: end, y: "max", z: "max" },
              offset: { x: scaled(-sign, stock), y: stock },
            },
          },
        }),
      ),
      ...sides.map(
        ({
          side,
          sign,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `release-rail-${side}`,
          color: wood,
          shape: {
            type: "strut",
            radius: rail,
            from: {
              part: "base",
              align: { z: "max" },
              offset: { x: scaled(sign * 0.5, beam) },
            },
            to: {
              part: `release-guide-${sign}`,
              align: { y: "max" },
              axes: "model",
              offset: { x: scaled(-sign, stock), y: scaled(-0.5, beam) },
            },
          },
        }),
      ),
      {
        id: "release-crossbar",
        color: wood,
        shape: {
          type: "strut",
          radius: rail,
          from: { part: "release-rail-right", align: { y: "max" } },
          to: { part: "release-rail-left", align: { y: "max" } },
        },
      },
      {
        id: "winch-shaft",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: {
            part: "post-right",
            align: { x: "min", y: "min" },
            offset: { x: scaled(-0.5, post), y: winch },
          },
          to: {
            part: "post-left",
            align: { x: "max", y: "min" },
            offset: { x: scaled(0.5, post), y: winch },
          },
        },
      },
      {
        id: "winch-drum",
        color: wood,
        shape: {
          type: "strut",
          radius: scaled(0.5, dim("drumDiameter")),
          from: {
            part: "post-right",
            align: { x: "max", y: "min" },
            offset: { y: winch },
          },
          to: {
            part: "post-left",
            align: { x: "min", y: "min" },
            offset: { y: winch },
          },
        },
      },
      {
        id: "winch-crank",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: "winch-shaft", align: { y: "max" } },
          to: {
            part: "winch-shaft",
            align: { y: "max" },
            axes: "model",
            offset: { y: winchRadius },
          },
        },
      },
      {
        id: "winch-grip",
        color: wood,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: "winch-crank", align: { y: "max" } },
          to: {
            part: "winch-crank",
            align: { y: "max" },
            axes: "model",
            offset: { x: dim("crankGrip") },
          },
        },
      },
      ...(slung
        ? ([
            {
              // The sling's loop slips off it as the arm comes up.
              id: "hook",
              color: iron,
              shape: {
                type: "strut",
                radius: scaled(0.5, dim("cordDiameter")),
                from: { part: "arm", align: { y: "max" }, axes: "model" },
                to: {
                  part: "arm",
                  align: { y: "max" },
                  axes: "model",
                  turn: { x: scaled(-1, dim("hookAngle")) },
                  reach: { z: dim("hookLength") },
                },
              },
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            Dimension
          >[])
        : []),
    ],
    fits: [
      {
        parts: ["base", "post-left", "post-right"],
        depth: { operator: "min" as const, left: beam, right: post },
      },
      { parts: ["axle", "post-left", "post-right"], depth: shaft },
      {
        parts: ["axle", "arm"],
        depth: { operator: "max" as const, left: shaft, right: butt },
      },
      ...(boxed
        ? [
            {
              parts: ["counterweight-axle", "counterweight", "arm"],
              depth: { operator: "max" as const, left: shaft, right: butt },
            },
          ]
        : []),
      ...(slung
        ? [
            {
              parts: ["arm", "hook"],
              depth: scaled(0.5, dim("cordDiameter")),
            },
          ]
        : []),
      {
        parts: ["release-carriage", "release-pin", "release-link"],
        depth: stock,
      },
      {
        parts: ["arm", "release-link"],
        depth: { operator: "max" as const, left: stock, right: radius },
      },
      {
        parts: [
          "base",
          "release-rail-left",
          "release-rail-right",
          "release-crossbar",
          "release-bed-1",
          "release-bed--1",
        ],
        depth: rail,
      },
      {
        parts: ["winch-shaft", "post-left", "post-right"],
        depth: scaled(0.5, post),
      },
      {
        parts: ["winch-shaft", "winch-drum"],
        depth: scaled(0.5, dim("drumDiameter")),
      },
      {
        parts: ["winch-shaft", "winch-crank", "winch-grip"],
        depth: stock,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min" } },
      },
      ...sides.map(
        ({
          side,
          end,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: { part: "base", align: { x: end, y: "min" } },
          child: { part: `post-${side}`, align: { x: end, y: "min" } },
        }),
      ),
      // The arm's own +Y runs along its long end.
      {
        parent: { part: null, offset: { y: axle }, turn: { x: 90 } },
        child: { part: "arm" },
      },
      ...(boxed
        ? ([
            {
              parent: { part: "arm", align: { y: "min" }, axes: "model", turn: {} },
              child: { part: "counterweight", align: { y: "max" } },
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelConnection,
            Dimension
          >[])
        : []),
      {
        parent: {
          part: "arm",
          align: { y: "max" },
          axes: "model",
          offset: { y: radius, ...(slung ? { z: dim("slingLength") } : {}) },
          turn: {},
        },
        child: { part: "pouch", align: { y: "min" } },
      },
      ...sides.map(
        ({
          side,
          end,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: { part: "pouch", align: { x: end, y: "max" } },
          child: { part: `pouch-${side}`, align: { x: end, y: "min" } },
        }),
      ),
      {
        parent: { part: "pouch", align: { y: "max", z: "min" } },
        child: { part: "pouch-back", align: { y: "min", z: "min" } },
      },
      // The carriage slides on the beds, whose open middle clears the drawbar.
      {
        parent: {
          part: "release-pin",
          align: { y: "min" },
          axes: "model",
          offset: { x: stock, y: scaled(-1, stock) },
          turn: {},
        },
        child: {
          part: "release-bed-1",
          align: { x: "min", y: "max", z: "min" },
        },
      },
      {
        parent: {
          part: "release-pin",
          align: { y: "min" },
          axes: "model",
          offset: { x: scaled(-1, stock), y: scaled(-1, stock) },
          turn: {},
        },
        child: {
          part: "release-bed--1",
          align: { x: "max", y: "max", z: "min" },
        },
      },
    ],
    joints: [
      {
        id: "arm",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: axle },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: reach,
        ...(hasReverse ? { reverse: cocked } : {}),
        carries: [
          "arm",
          "axle",
          ...(slung ? ["hook"] : cradle),
          ...(boxed ? ["counterweight-axle"] : []),
        ],
      },
      ...(boxed
        ? ([
            {
              id: "counterweight",
              kind: "hinge",
              at: {
                part: "counterweight",
                align: { y: "max" },
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 0, z: 1 },
                },
              },
              travel: cocked,
              reverse: reach,
              carries: ["counterweight"],
              rides: "arm",
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelJoint<AutoMovieArchetypeSiegeEngine.Affordance>,
            Dimension
          >[])
        : []),
      ...(slung
        ? ([
            {
              // Its cords turn all the way round the tip.
              id: "sling",
              kind: "hinge",
              endless: true,
              at: {
                part: "arm",
                align: { y: "max" },
                axes: "model",
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 0, z: 1 },
                },
              },
              carries: cradle,
            },
          ] satisfies IAutoMovieModelDeclaration.INode<
            IAutoMovieModelJoint<AutoMovieArchetypeSiegeEngine.Affordance>,
            Dimension
          >[])
        : []),
      {
        id: "pin",
        kind: "slider",
        at: {
          part: "release-carriage",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: pinDiameter,
        length: pinLength,
        travel: pinTravel,
        carries: ["release-pin", "release-link", "release-carriage"],
        rides: null,
      },
      {
        id: "winch",
        kind: "hinge",
        label: "crank",
        endless: true,
        at: {
          part: "winch-shaft",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: winchRadius,
        carries: ["winch-shaft", "winch-drum", "winch-crank", "winch-grip"],
        rides: null,
      },
    ],
    relations: [
      { type: "above", things: ["arm", "winch-crank", "winch-grip"] },
      { type: "apart", things: ["winch-drum"], from: ["base"] },
      {
        type: "apart",
        things: boxed ? ["counterweight", "arm"] : ["arm"],
        from: ["post-left", "post-right", "winch-drum", "winch-shaft"],
      },
    ],
    sites: touching([
      {
        id: "pouch",
        at: { part: "pouch", align: { y: "max" } },
      },
      {
        id: "frame",
        at: { part: "base", align: { y: "max" } },
        width,
        depth: long,
      },
    ]),
    lines: sides.map(({ side, sign, end }) => ({
      id: `sling-${side}`,
      color: cord,
      radius: scaled(0.5, dim("cordDiameter")),
      from: {
        part: "arm",
        align: { y: "max" },
        axes: "model",
        offset: { x: scaled(sign, radius) },
      },
      to: {
        part: "pouch",
        align: { x: end, y: "max", ...(slung ? { z: "min" as const } : {}) },
      },
    })),
    rig: {
      couplings: [
        // The box hangs plumb however the arm turns.
        ...(boxed ? [geared<Dimension>("counterweight", "arm", -1)] : []),
        {
          type: "sum",
          id: "releaseCatch",
          terms: [{ coordinate: { of: "arm" }, factor: 1 }],
          range: { least: down, most: down },
          while: [
            { coordinate: { of: "arm" }, range: { least: down, most: down } },
            home,
          ],
        },
        {
          type: "sum",
          id: "windlassRopes",
          terms: [
            { coordinate: { of: "arm" }, factor: winchRatio },
            { coordinate: { of: "winch" }, factor: 1 },
          ],
          range: { least: 0, most: 0 },
          while: [home],
          at: "engaged",
        },
      ],
      ...(slung && {
        // Cords about a tip resist no turn.
        coordinates: [
          {
            coordinate: { of: "sling" },
            stiffness: 0,
            damping: 0,
            friction: 0,
          },
        ],
        loose: [{ type: "joints" as const, id: "slingSwing", joints: ["sling"] }],
      }),
    },
    physics: { mass: dim("mass"), material: "composite", acoustic: "wood" },
  };
}
