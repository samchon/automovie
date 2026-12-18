import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";
import { SIEGE_CORD_RADIUS } from "./SIEGE_CORD_RADIUS";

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
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeSiegeEngine.Dimension>,
  kind: AutoMovieArchetypeSiegeEngine.Kind,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  AutoMovieArchetypeSiegeEngine.Dimension
> {
  const {
    armLength: long,
    shortArm: short,
    axleHeight: axle,
    frameWidth: width,
    cocked,
    winchRadius,
    winchRatio,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSiegeEngine.Dimension, number>
  >;
  const { post, beam, box, pin, winch } = SIEGE_ARM_ESTIMATES;
  const wood: string = "#6b5a3e";
  const iron: string = "#5a5a5a";
  const cord: string = "#645139";
  const hung: boolean = kind === "trebuchet";
  /**
   * A share of one dimension, moved by a fixed length or angle; `NaN` for a
   * dimension the draw lacks, which the compiler then reports.
   */
  const linear = (value: number, factor: number, add: number): number =>
    Number.isFinite(value)
      ? AutoMovieCoreModelCompiler.derive(
          { terms: [{ factor, powers: { value: 1 } }, { factor: add }] },
          { value },
        )
      : Number.NaN;
  // Energy kept, the arm swings through straight up and as far again.
  const reach: number = linear(cocked, 1, 180);
  const radius: number = SIEGE_ARM_ESTIMATES.arm[kind];
  const shaft: number = SIEGE_ARM_ESTIMATES.shaft[kind];
  // The cradle is as wide as the arm and a sixth of that thick.
  const section: number = 2 * radius;
  const board: number = section / 6;
  const stock: number = pin.aperture / 2;
  const guide: number = pin.length + pin.pull;
  const rail: number = beam / 2 - stock;
  const crank: number = linear(width, 0.5, post);
  // Half the axle past the posts, and half the drum between them.
  const span: number = linear(width, 0.5, post / 2);
  const drum: number = linear(width, 0.5, -post / 2);
  // Where the pin starts and ends, its guide's far end and the rail's.
  const pinStart: number = linear(long, 1, -pin.length / 2);
  const pinEnd: number = linear(long, 1, pin.length / 2);
  const guideEnd: number = linear(long, 1, pin.pull + pin.length / 2);
  const railEnd: number = linear(long, 0.5, pin.pull + pin.length / 2);
  const crankTop: number = linear(winchRadius, 1, winch);
  const gripEnd: number = linear(crank, 1, pin.length);
  const pouchTop: number = linear(axle, 1, radius);
  const sides = [
    { side: "left", sign: 1, end: "max" },
    { side: "right", sign: -1, end: "min" },
  ] as const;

  return {
    id,
    name: kind,
    dimensions,
    derived: { reach },
    parts: [
      {
        id: "base",
        color: wood,
        shape: { type: "box", width, height: beam, depth: long },
      },
      ...sides.map(
        ({ side }): IAutoMovieModelElement => ({
          id: `post-${side}`,
          color: wood,
          shape: { type: "box", width: post, height: axle, depth: post },
        }),
      ),
      {
        id: "arm",
        color: wood,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: axle, z: -short } },
          to: { part: null, offset: { y: axle, z: long } },
        },
      },
      ...(hung
        ? ([
            {
              id: "counterweight",
              color: iron,
              shape: { type: "box", width: box, height: box, depth: box },
            },
          ] satisfies IAutoMovieModelElement[])
        : []),
      {
        id: "axle",
        color: wood,
        shape: {
          type: "strut",
          radius: shaft,
          from: {
            part: null,
            offset: { x: -span, y: axle },
          },
          to: { part: null, offset: { x: span, y: axle } },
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
          ] satisfies IAutoMovieModelElement[])
        : []),
      {
        id: "pouch",
        color: cord,
        shape: { type: "box", width: section, height: board, depth: section },
      },
      ...sides.map(
        ({ side }): IAutoMovieModelElement => ({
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
        ({ sign }): IAutoMovieModelElement => ({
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
          from: { part: null, offset: { x: -beam / 2, y: beam, z: long } },
          to: { part: null, offset: { x: beam / 2, y: beam, z: long } },
        },
      },
      ...sides.map(
        ({ side, sign }): IAutoMovieModelElement => ({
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
              part: "base",
              align: { z: "max" },
              offset: {
                x: (sign * beam) / 2,
                z: railEnd,
              },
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
        id: "release-pin",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: {
            part: null,
            offset: { y: beam, z: pinStart },
          },
          to: { part: null, offset: { y: beam, z: pinEnd } },
        },
      },
      {
        id: "release-link",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: null, offset: { y: beam, z: long } },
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
        ({ sign }): IAutoMovieModelElement => ({
          id: `release-guide-${sign}`,
          color: iron,
          shape: {
            type: "strut",
            radius: stock,
            from: {
              part: null,
              offset: {
                x: sign * (beam / 2 + stock),
                y: beam,
                z: pinStart,
              },
            },
            to: {
              part: null,
              offset: {
                x: sign * (beam / 2 + stock),
                y: beam,
                z: guideEnd,
              },
            },
          },
        }),
      ),
      {
        id: "winch-shaft",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: null, offset: { x: -crank, y: winch } },
          to: { part: null, offset: { x: crank, y: winch } },
        },
      },
      {
        id: "winch-drum",
        color: wood,
        shape: {
          type: "strut",
          radius: beam / 2,
          from: { part: null, offset: { x: -drum, y: winch } },
          to: { part: null, offset: { x: drum, y: winch } },
        },
      },
      {
        id: "winch-crank",
        color: iron,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: null, offset: { x: crank, y: winch } },
          to: { part: null, offset: { x: crank, y: crankTop } },
        },
      },
      {
        id: "winch-grip",
        color: wood,
        shape: {
          type: "strut",
          radius: stock,
          from: { part: null, offset: { x: crank, y: crankTop } },
          to: { part: null, offset: { x: gripEnd, y: crankTop } },
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min" } },
      },
      ...sides.map(
        ({ side, end }): IAutoMovieModelConnection => ({
          parent: { part: "base", align: { x: end, y: "min" } },
          child: { part: `post-${side}`, align: { y: "min" } },
        }),
      ),
      ...(hung
        ? ([
            {
              parent: { part: null, offset: { y: axle, z: -short } },
              child: { part: "counterweight", align: { y: "max" } },
            },
          ] satisfies IAutoMovieModelConnection[])
        : []),
      {
        parent: { part: null, offset: { y: pouchTop, z: long } },
        child: { part: "pouch", align: { y: "max" } },
      },
      ...sides.map(
        ({ side, end }): IAutoMovieModelConnection => ({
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
          part: null,
          offset: { x: stock, y: beam - stock, z: pinStart },
        },
        child: {
          part: "release-bed-1",
          align: { x: "min", y: "max", z: "min" },
        },
      },
      {
        parent: {
          part: null,
          offset: { x: -stock, y: beam - stock, z: pinStart },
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
        ...(cocked > 0 ? { reverse: cocked } : {}),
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
          ] satisfies IAutoMovieModelJoint<AutoMovieArchetypeSiegeEngine.Affordance>[])
        : []),
      {
        id: "pin",
        kind: "slider",
        at: {
          part: null,
          offset: { y: beam, z: long },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: pin.aperture,
        length: pin.length,
        travel: pin.pull,
        carries: ["release-pin", "release-link", "release-carriage"],
      },
      {
        id: "winch",
        kind: "crank",
        at: {
          part: null,
          offset: { x: crank, y: winch },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: winchRadius,
        follows: { type: "ratio", id: "arm", ratio: -winchRatio },
        carries: ["winch-shaft", "winch-drum", "winch-crank", "winch-grip"],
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
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
