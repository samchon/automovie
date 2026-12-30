import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { WINDOW_COLORS } from "./WINDOW_COLORS";

/**
 * Two jambs and a head round the opening and its sashes, each of four rails round
 * one pane. A window that states its sill's height stands on a piece of wall up to
 * there. One without stands in the hole of a wall, its foot at the origin.
 *
 * A casement's one sash fills the opening. A hung or a sliding window has two on
 * neighbouring tracks, which overlap by a rail where they meet: the one nearer
 * `+Z` moves over the fixed one behind it. The handle stands on a hung sash's
 * bottom rail, or at its own height on the stile that leaves the frame: a
 * casement's `-X` and a sliding sash's `+X`. The moving pane breaks out alone.
 *
 * @param shared The side of the opening that two sashes share, or `null` for one sash
 *   that swings.
 */
export function declareWindow(
  params: AutoMovieArchetypeWindow.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  build: AutoMovieArchetypeWindow.IBuild,
  shared: "width" | "height" | null,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWindow.Affordance, Dimension> {
  const colors = { ...WINDOW_COLORS, ...params.colors };
  const { kind, id = "window", location, fractureEnergy } = params;
  const { rail, depth, pane, wall, frame, handle } = build;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const walled: boolean = params.sillHeight !== undefined;
  const sillHeight: Length = walled ? quantity<Dimension>("sillHeight") : 0;
  const right = scaled<Dimension>(0.5, width);
  const left = scaled<Dimension>(-0.5, width);
  const head = sum<Dimension>(sillHeight, height);
  const jamb = sum<Dimension>(height, frame);
  const [paired, rises] = [shared !== null, shared === "height"];
  // Two sashes share a side of the opening and a rail.
  const sashSide = (side: "width" | "height", whole: Length): Length =>
    shared === side ? sum<Dimension>(scaled(0.5, whole), scaled<Dimension>(0.5, rail)) : whole;
  const sashWidth = sashSide("width", width);
  const sashHeight = sashSide("height", height);
  const track: Length = paired ? scaled<Dimension>(0.5, depth) : 0;
  const box = (
    name: string,
    x: Length,
    y: Length,
    z: Length,
    color: string = colors.frame,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    color,
    shape: { type: "box", width: x, height: y, depth: z },
  });
  const sash = (
    name: string,
    glass: string,
  ): Node<IAutoMovieModelElement>[] => {
    const clear = difference<Dimension>(sashWidth, scaled<Dimension>(2, rail));
    return [
      box(`${name}-left`, rail, sashHeight, depth),
      box(`${name}-bottom`, clear, rail, depth),
      box(`${name}-right`, rail, sashHeight, depth),
      box(`${name}-top`, clear, rail, depth),
      box(glass, clear, difference(sashHeight, scaled<Dimension>(2, rail)), pane, colors.glass),
    ];
  };
  const place = (
    part: string,
    offset: Readonly<{ x?: Length; y: Length; z?: Length }>,
    align: IAutoMovieModelConnection["child"]["align"],
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset },
    child: { part, align },
  });
  /** A sash from its `-X` lower corner on its track. */
  const seat = (
    name: string,
    glass: string,
    corner: Readonly<{ x: Length; y: Length }>,
    z: Length,
  ): Node<IAutoMovieModelConnection>[] => {
    const { x, y } = corner;
    const inner = sum<Dimension>(x, rail);
    return [
      place(`${name}-left`, { x, y, z }, { x: "min", y: "min" }),
      place(
        `${name}-right`,
        { x: sum(x, sashWidth), y, z },
        { x: "max", y: "min" },
      ),
      place(`${name}-bottom`, { x: inner, y, z }, { x: "min", y: "min" }),
      place(
        `${name}-top`,
        { x: inner, y: sum(y, sashHeight), z },
        { x: "min", y: "max" },
      ),
      place(glass, { x: inner, y: sum(y, rail), z }, { x: "min", y: "min" }),
    ];
  };
  const moving = {
    x: difference<Dimension>(right, sashWidth),
    y: sillHeight,
  };
  const fixed = {
    x: left,
    y: difference<Dimension>(head, sashHeight),
  };
  // The handle's middle on the stile that leaves the frame, or on the rail.
  const middle: Length =
    rises
      ? 0
      : paired
        ? difference<Dimension>(right, handle.inset)
        : sum<Dimension>(left, handle.inset);
  const grasp = (x: Length, off: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: {
      x: sum(middle, x),
      y:
        rises
          ? sum<Dimension>(sillHeight, handle.rise)
          : quantity<Dimension>("handleHeight"),
      z: sum<Dimension>(sum<Dimension>(track, scaled<Dimension>(0.5, depth)), off),
    },
  });
  /** The middle of the opening's foot, or the front edge there. */
  const foot = (z: 0 | "max"): Node<IAutoMovieModelAnchor> =>
    walled
      ? { part: "wall", align: { y: "max", ...(z && { z }) } }
      : { part: null, offset: { z: z && scaled<Dimension>(0.5, wall) } };
  const mounts = [
    { id: "handle-mount-right", x: difference<Dimension>(handle.radius, scaled<Dimension>(0.5, handle.length)) },
    { id: "handle-mount-left", x: difference<Dimension>(scaled<Dimension>(0.5, handle.length), handle.radius) },
  ];
  return {
    type: "model",
    id,
    location,
    name: `${kind} window`,
    draw,
    parts: [
      ...(walled
        ? [box("wall", sum(width, scaled<Dimension>(2, frame)), sillHeight, wall)]
        : []),
      box("jamb-left", frame, jamb, wall),
      box("jamb-right", frame, jamb, wall),
      box("head", width, frame, wall),
      ...sash("sash", "pane"),
      ...(paired ? sash("fixed-sash", "fixed-pane") : []),
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "strut",
          radius: handle.radius,
          from: grasp(scaled<Dimension>(-0.5, handle.length), handle.stand),
          to: grasp(scaled<Dimension>(0.5, handle.length), handle.stand),
        },
      },
      ...mounts.map(
        ({ id: mount, x }): Node<IAutoMovieModelElement> => ({
          id: mount,
          color: colors.handle,
          shape: {
            type: "strut",
            radius: handle.mount,
            from: grasp(x, 0),
            to: grasp(x, handle.stand),
          },
        }),
      ),
    ],
    connections: [
      ...(walled ? [place("wall", { y: 0 }, { y: "min" })] : []),
      place("jamb-left", { x: right, y: sillHeight }, { x: "min", y: "min" }),
      place("jamb-right", { x: left, y: sillHeight }, { x: "max", y: "min" }),
      place("head", { y: head }, { y: "min" }),
      ...seat("sash", "pane", moving, track),
      ...(paired ? seat("fixed-sash", "fixed-pane", fixed, scaled<Dimension>(-1, track)) : []),
    ],
    // Each handle mount ends in the handle bar's axis.
    fits: [
      {
        parts: ["handle", ...mounts.map((mount) => mount.id)],
        depth: larger(handle.radius, handle.mount),
      },
    ],
    // A sash that slides stays between the sill, the head and the jambs.
    ...(paired
      ? {
          relations: [
            {
              type: "apart" as const,
              things: ["sash-left", "sash-right", "sash-bottom", "sash-top"],
              from: [
                ...(walled ? ["wall"] : []),
                "head",
                "jamb-left",
                "jamb-right",
              ],
            },
          ],
        }
      : {}),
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
          ...mounts.map((mount) => mount.id),
        ],
        ...(!paired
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
              travel: quantity<Dimension>("swing"),
            }
          : {
              kind: "slider",
              at: {
                part: "handle",
                axes: "model",
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along:
                    rises
                      ? { x: 0, y: 1, z: 0 }
                      : { x: -1, y: 0, z: 0 },
                },
              },
              travel: quantity<Dimension>("travel"),
            }),
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: scaled<Dimension>(2, handle.radius),
        length: handle.length,
      },
      {
        id: "sillEdge",
        at: foot("max"),
        length: width,
      },
      {
        id: "aperture",
        at: {
          ...foot(0),
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width,
        height,
      },
    ]),
    fragments: [{ id: "shards", parts: ["pane"] }],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "glass",
      ...(fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: quantity<Dimension>("fractureEnergy") } }),
    },
  };
}
type Dimension = AutoMovieArchetypeWindow.DrawDimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
