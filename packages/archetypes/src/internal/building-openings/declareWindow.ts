import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { WINDOW_HANDLE_RADIUS } from "./WINDOW_HANDLE_RADIUS";
import { WINDOW_SASH } from "./WINDOW_SASH";

/**
 * A piece of wall up to the sill, two jambs and a head round the opening, and a
 * sash of four rails round one pane.
 *
 * The handle stands on a hung sash's bottom rail, or at its own height on the
 * stile that leaves the frame: a casement's `-X` and a sliding sash's `+X`. Its
 * insets from the sash's edges are picture only. The pane breaks out alone.
 */
export function declareWindow(
  params: AutoMovieArchetypeWindow.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWindow.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindow.Affordance,
  AutoMovieArchetypeWindow.Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<
    T,
    AutoMovieArchetypeWindow.Dimension
  >;
  type Anchor = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelAnchor,
    AutoMovieArchetypeWindow.Dimension
  >;
  type Length = IAutoMovieModelDeclaration.IBind<
    number,
    AutoMovieArchetypeWindow.Dimension
  >;
  const { kind, id = "window", location, fractureEnergy } = params;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const sillHeight = { dimension: "sillHeight" } as const;
  const handleHeight = { dimension: "handleHeight" } as const;
  const swing = { dimension: "swing" } as const;
  const travel = { dimension: "travel" } as const;
  const mass = { dimension: "mass" } as const;
  const { rail, depth, pane } = WINDOW_SASH;
  const wall: number = 0.12;
  // One paint covers the wall, the jambs and the sash.
  const FRAME: string = "#d8d2c4";
  const box = (
    name: string,
    x: Length,
    y: Length,
    z: Length,
    color: string,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    color,
    shape: { type: "box", width: x, height: y, depth: z },
  });
  const between: Length = { operator: "-", left: width, right: 2 * rail };
  const right: Length = { operator: "*", left: 0.5, right: width };
  const left: Length = { operator: "*", left: -0.5, right: width };
  const sign: 1 | -1 = kind === "casement" ? -1 : 1;
  // The handle's ends on the stile that leaves the frame, `x` off its middle.
  const stile = (x: number): Length => ({
    operator: "+",
    left: { operator: "*", left: sign * 0.5, right: width },
    right: x - sign * 0.07,
  });
  const grasp = (x: number): Anchor =>
    kind === "hung"
      ? {
          part: "wall",
          align: { y: "max" },
          offset: { x, y: 0.04, z: 0.035 },
        }
      : {
          part: "wall",
          align: { y: "min" },
          offset: {
            x: stile(x),
            y: handleHeight,
            z: 0.035,
          },
        };
  return {
    type: "model",
    id,
    location,
    name: `${kind} window`,
    draw,
    parts: [
      box("wall", { operator: "+", left: width, right: 0.2 }, sillHeight, wall, FRAME),
      box("jamb-left", 0.1, { operator: "+", left: height, right: 0.1 }, wall, FRAME),
      box("jamb-right", 0.1, { operator: "+", left: height, right: 0.1 }, wall, FRAME),
      box("head", width, 0.1, wall, FRAME),
      box("sash-left", rail, height, depth, FRAME),
      box("sash-bottom", between, rail, depth, FRAME),
      box("sash-right", rail, height, depth, FRAME),
      box("sash-top", between, rail, depth, FRAME),
      box(
        "pane",
        between,
        { operator: "-", left: height, right: 2 * rail },
        pane,
        "#a9c8d8",
      ),
      {
        id: "handle",
        color: "#55595f",
        shape: {
          type: "strut",
          radius: WINDOW_HANDLE_RADIUS,
          from: grasp(-0.05),
          to: grasp(0.05),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wall", align: { y: "min" } } },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { x: right } },
        child: { part: "jamb-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { x: left } },
        child: { part: "jamb-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { y: height } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: { part: "jamb-right", align: { x: "max", y: "min" } },
        child: { part: "sash-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "jamb-left", align: { x: "min", y: "min" } },
        child: { part: "sash-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" } },
        child: { part: "sash-bottom", align: { y: "min" } },
      },
      {
        parent: { part: "head", align: { y: "min" } },
        child: { part: "sash-top", align: { y: "max" } },
      },
      {
        parent: { part: "sash-bottom", align: { y: "max" } },
        child: { part: "pane", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "sash",
        rides: null,
        carries: [
          "sash-left",
          "sash-right",
          "sash-bottom",
          "sash-top",
          "pane",
          "handle",
        ],
        ...(kind === "casement"
          ? {
              kind: "hinge",
              at: {
                part: "sash-right",
                align: { x: "max" },
                facing: {
                  out: { x: 0, y: -1, z: 0 },
                  along: { x: -1, y: 0, z: 0 },
                },
              },
              travel: swing,
            }
          : {
              kind: "slider",
              at: {
                part: "handle",
                axes: "model",
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along:
                    kind === "hung"
                      ? { x: 0, y: 1, z: 0 }
                      : { x: -1, y: 0, z: 0 },
                },
              },
              travel,
            }),
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: 2 * WINDOW_HANDLE_RADIUS,
        length: 0.1,
      },
      {
        id: "sill",
        kind: "ledge",
        at: { part: "wall", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "aperture",
        kind: "aperture",
        at: {
          part: "wall",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width,
        height,
      },
    ],
    fragments: [{ id: "shards", parts: ["pane"] }],
    physics: {
      mass,
      material: "composite",
      acoustic: "glass",
      ...(fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: { dimension: "fractureEnergy" } } }),
    },
  };
}
