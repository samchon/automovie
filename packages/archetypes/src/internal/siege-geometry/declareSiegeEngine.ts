import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";
import { SIEGE_CORD_RADIUS } from "./SIEGE_CORD_RADIUS";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = (
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> => ({ dimension });

const negated = (
  value: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: -1,
});

/**
 * A lever-arm stone thrower standing on its base, the long end of its arm level
 * toward `+Z`. The arm turns on an axle across the posts and bears an open
 * cradle hung from two folded slings; a trebuchet's box hangs from the short
 * end. The release pin slides along a trestle joined to the base, and the
 * windlass passes through the posts.
 *
 * Hansen 1992 describes the axles in bearings, the net pouch, the separate
 * firing catch and the loading tackle
 * (https://linnamuuseum.ee/JaanMarss/juhendid/Mehaanilised_kaugrelvad_keskajal/andmebaas/Middelaldercentret/Peter%20Vemming%20Hansen/acta.html).
 */
export function declareSiegeEngine(
  kind: AutoMovieArchetypeSiegeEngine.Kind,
  hasReverse: boolean,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  Dimension
> {
  const long: Quantity = dim("armLength");
  const short: Quantity = dim("shortArm");
  const axle: Quantity = dim("axleHeight");
  const width: Quantity = dim("frameWidth");
  const cocked: Quantity = dim("cocked");
  const reach: Quantity = dim("reach");
  const winchRadius: Quantity = dim("winchRadius");
  const winchRatio: Quantity = dim("winchRatio");
  const { post, beam, box, pin, winch } = SIEGE_ARM_ESTIMATES;
  const wood: string = "#6b5a3e";
  const iron: string = "#5a5a5a";
  const cord: string = "#645139";
  const hung: boolean = kind === "trebuchet";
  const { butt, tip: radius } = SIEGE_ARM_ESTIMATES.arm[kind];
  const shaft: number = SIEGE_ARM_ESTIMATES.shaft[kind];
  // The cradle is as wide as the arm's tip and a sixth of that thick.
  const section: number = 2 * radius;
  const board: number = section / 6;
  const stock: number = pin.aperture / 2;
  const guide: number = pin.length + pin.pull;
  const rail: number = beam / 2 - stock;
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
        shape: {
          type: "loft",
          outer: [
            { y: negated(short), radius: butt, segments: 16 },
            { y: 0, radius: butt, segments: 16 },
            { y: long, radius, segments: 16 },
          ],
        },
      },
      ...(hung
        ? ([
            {
              id: "counterweight",
              color: iron,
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
      ...(hung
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
          shape: { type: "box", width: board, height: radius, depth: section },
        }),
      ),
      {
        id: "pouch-back",
        color: cord,
        shape: {
          type: "box",
          width: section - 2 * board,
          height: radius,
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
            width: beam / 2 + stock,
            height: 2 * stock,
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
            offset: { x: -beam / 2, z: long },
          },
          to: {
            part: "base",
            align: { y: "max" },
            offset: { x: beam / 2, z: long },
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
            offset: { z: -pin.length / 2 },
          },
          to: {
            part: "release-carriage",
            axes: "model",
            offset: { z: pin.length / 2 },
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
              offset: { x: -sign * stock, y: stock },
            },
            to: {
              part: `release-bed-${sign}`,
              align: { x: end, y: "max", z: "max" },
              offset: { x: -sign * stock, y: stock },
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
              offset: { x: (sign * beam) / 2 },
            },
            to: {
              part: `release-guide-${sign}`,
              align: { y: "max" },
              axes: "model",
              offset: { x: -sign * stock, y: -beam / 2 },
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
            offset: { x: -post / 2, y: winch },
          },
          to: {
            part: "post-left",
            align: { x: "max", y: "min" },
            offset: { x: post / 2, y: winch },
          },
        },
      },
      {
        id: "winch-drum",
        color: wood,
        shape: {
          type: "strut",
          radius: beam / 2,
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
            offset: { x: pin.length },
          },
        },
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
          child: { part: `post-${side}`, align: { y: "min" } },
        }),
      ),
      // The arm's own +Y runs along its long end.
      {
        parent: { part: null, offset: { y: axle }, turn: { x: 90 } },
        child: { part: "arm" },
      },
      ...(hung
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
          offset: { y: radius },
          turn: {},
        },
        child: { part: "pouch", align: { y: "max" } },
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
          offset: { x: stock, y: -stock },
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
          offset: { x: -stock, y: -stock },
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
        // A traction engine's arm starts level, so it has no travel below it.
        ...(hasReverse ? { reverse: cocked } : {}),
        carries: [
          "arm",
          "axle",
          "pouch",
          "pouch-left",
          "pouch-right",
          "pouch-back",
          ...(hung ? ["counterweight-axle"] : []),
        ],
      },
      ...(hung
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
              follows: { type: "ratio", id: "arm", ratio: -1 },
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
        grip: "power",
        aperture: pin.aperture,
        length: pin.length,
        travel: pin.pull,
        carries: ["release-pin", "release-link", "release-carriage"],
        rides: null,
      },
      {
        id: "winch",
        kind: "crank",
        at: {
          part: "winch-shaft",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: winchRadius,
        follows: { type: "ratio", id: "arm", ratio: negated(winchRatio) },
        carries: ["winch-shaft", "winch-drum", "winch-crank", "winch-grip"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "pouch",
        kind: "socket",
        at: { part: "pouch", align: { y: "max" } },
      },
      {
        id: "frame",
        kind: "surface",
        at: { part: "base", align: { y: "max" } },
        width,
        depth: long,
      },
    ],
    lines: sides.map(({ side, sign, end }) => ({
      id: `sling-${side}`,
      color: cord,
      radius: SIEGE_CORD_RADIUS,
      from: {
        part: "arm",
        align: { y: "max" },
        axes: "model",
        offset: { x: sign * radius },
      },
      to: { part: "pouch", align: { x: end, y: "max" } },
    })),
    physics: { mass: dim("mass"), material: "composite", acoustic: "wood" },
  };
}
