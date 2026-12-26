import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { squareNet } from "../contact-surfaces/squareNet";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A net across the middle between its posts, a glass back wall at each end, and
 * beside it on each side a high panel and then a lower one. A framed wire fence
 * closes the rest but for an opening on each side of the net.
 */
export function declarePadelCourt(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePadelCourt.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePadelCourt.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.padelCourt, ...params.colors };
  const width = quantity<Dimension>("width");
  const net = quantity<Dimension>("net");
  const netEnd = quantity<Dimension>("netEnd");
  const band = quantity<Dimension>("netBand");
  const twine = quantity<Dimension>("twine");
  const post = quantity<Dimension>("post");
  const wall = quantity<Dimension>("wall");
  const step = quantity<Dimension>("step");
  const panel = quantity<Dimension>("panel");
  const sheet = quantity<Dimension>("sheet");
  const fence = quantity<Dimension>("fence");
  const endFence = quantity<Dimension>("endFence");
  const wire = quantity<Dimension>("wire");
  const frame = quantity<Dimension>("frame");
  const end = scaled(0.5, quantity<Dimension>("length"));
  const side = scaled(0.5, width);
  const gap = scaled(0.5, quantity<Dimension>("openingWidth"));
  // Where the walls end, from the middle, and what the fence closes from there on.
  const walled = difference(end, scaled(2, panel));
  const open = difference(walled, gap);

  // Each wall touches the playing area with the face turned toward it. The left is
  // the one of a player who faces the far end.
  const backs = [
    { name: "nearBackWall", fence: "nearBackFence", toward: -1, face: "max" },
    { name: "farBackWall", fence: "farBackFence", toward: 1, face: "min" },
  ] as const;
  const sides = [
    {
      name: "nearLeft",
      across: 1,
      toward: -1,
      inner: "min",
      back: "min",
      front: "max",
    },
    {
      name: "nearRight",
      across: -1,
      toward: -1,
      inner: "max",
      back: "min",
      front: "max",
    },
    {
      name: "farLeft",
      across: 1,
      toward: 1,
      inner: "min",
      back: "max",
      front: "min",
    },
    {
      name: "farRight",
      across: -1,
      toward: 1,
      inner: "max",
      back: "max",
      front: "min",
    },
  ] as const;

  // The wires are two crossed layers, and their inner side is in line with the
  // walls'.
  const outside = sum(side, wire);
  const rim = scaled(0.5, wire);
  const fences: readonly IFence[] = [
    ...backs.map(
      ({ fence: name, toward }): IFence => ({
        name,
        x: scaled(-1, side),
        z: scaled(toward, sum(end, wire)),
        turn: 0,
        run: width,
        low: wall,
        high: endFence,
      }),
    ),
    ...sides.flatMap(({ name, across, toward }): IFence[] => {
      const x = scaled(across, outside);
      return [
        {
          name: `${name}HighFence`,
          x,
          z: toward === 1 ? difference(end, panel) : scaled(-1, end),
          turn: -90,
          run: panel,
          low: wall,
          high: endFence,
        },
        {
          name: `${name}LowFence`,
          x,
          z: toward === 1 ? walled : difference(panel, end),
          turn: -90,
          run: panel,
          low: step,
          high: fence,
        },
        {
          name: `${name}Fence`,
          x,
          z: toward === 1 ? gap : scaled(-1, walled),
          turn: -90,
          run: open,
          low: 0,
          high: fence,
        },
      ];
    }),
    ...([
      ["leftLintelFence", 1],
      ["rightLintelFence", -1],
    ] as const).map(
      ([name, across]): IFence => ({
        name,
        x: scaled(across, outside),
        z: scaled(-1, gap),
        turn: -90,
        run: quantity<Dimension>("openingWidth"),
        low: quantity<Dimension>("openingHeight"),
        high: fence,
      }),
    ),
  ];

  // The frame's posts stand behind the walls and the fence, one at every joint.
  const behind = {
    operator: "max",
    left: sheet,
    right: scaled(2, wire),
  } as const;
  const posts = sides.flatMap(({ name, across, toward }) => {
    const x = scaled(across, sum(side, behind));
    return [
      {
        name: `${name}CornerPost`,
        across,
        x,
        z: scaled(toward, end),
        tall: endFence,
      },
      {
        name: `${name}HighPost`,
        across,
        x,
        z: scaled(toward, difference(end, panel)),
        tall: endFence,
      },
      {
        name: `${name}LowPost`,
        across,
        x,
        z: scaled(toward, walled),
        tall: fence,
      },
      {
        name: `${name}OpeningPost`,
        across,
        x,
        z: scaled(toward, gap),
        tall: fence,
      },
    ];
  });

  // The net fills what its posts leave, and the band is its upper edge.
  const reach = difference(side, post);
  const hem = difference(net, band);
  const endHem = difference(netEnd, band);
  const halves = [
    { name: "netMeshLeft", to: reach },
    { name: "netMeshRight", to: scaled(-1, reach) },
  ] as const;
  /** The sagging edge from the net's right end over its middle to its left. */
  const edge = (
    ends: Bind<number>,
    middle: Bind<number>,
  ): readonly Bind<IAutoMovieVector2>[] => [
    { x: scaled(-1, reach), y: ends },
    { x: 0, y: middle },
    { x: reach, y: ends },
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "padelCourt",
    name: "padel court",
    draw,
    parts: [
      {
        // An undrawn panel that stops the ball and weighs behind the netting.
        id: "net",
        color: colors.net,
        opacity: 0,
        density: quantity<Dimension>("netDensity"),
        shape: {
          type: "extrusion",
          outer: [
            { x: reach, y: 0 },
            { x: scaled(-1, reach), y: 0 },
            ...edge(endHem, hem),
          ],
          depth: twine,
        },
      },
      ...halves.map(
        ({ name, to }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.net,
          drawn: true,
          shape: squareNet<Dimension>({
            corners: [
              // The lowest string lies on the court.
              { x: 0, y: scaled(0.5, twine) },
              { x: to, y: scaled(0.5, twine) },
              { x: to, y: endHem },
              { x: 0, y: hem },
            ],
            pitch: quantity<Dimension>("netMesh"),
            twine,
          }),
        }),
      ),
      {
        id: "netBand",
        color: colors.band,
        density: quantity<Dimension>("netDensity"),
        shape: {
          type: "extrusion",
          outer: [
            ...edge(endHem, hem),
            { x: reach, y: netEnd },
            { x: 0, y: net },
            { x: scaled(-1, reach), y: netEnd },
          ],
          depth: quantity<Dimension>("netBandThickness"),
        },
      },
      ...(["leftNetPost", "rightNetPost"] as const).map(
        (id): Node<IAutoMovieModelElement> => ({
          id,
          color: colors.steel,
          shape: {
            type: "box",
            width: post,
            height: quantity<Dimension>("postHeight"),
            depth: post,
          },
        }),
      ),
      ...backs.map(
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.glass,
          shape: { type: "box", width, height: wall, depth: sheet },
        }),
      ),
      ...sides.flatMap(({ name }): Node<IAutoMovieModelElement>[] => [
        {
          id: `${name}High`,
          color: colors.glass,
          shape: { type: "box", width: sheet, height: wall, depth: panel },
        },
        {
          id: `${name}Low`,
          color: colors.glass,
          shape: { type: "box", width: sheet, height: step, depth: panel },
        },
      ]),
      ...posts.map(
        ({ name, tall }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.steel,
          shape: { type: "box", width: frame, height: tall, depth: frame },
        }),
      ),
      ...fences.flatMap((
        { name, run, low, high },
      ): Node<IAutoMovieModelElement>[] => {
        const rise = difference(high, low);
        return [
          {
            // An undrawn panel that stops the ball and weighs behind the wires.
            id: name,
            color: colors.steel,
            opacity: 0,
            density: quantity<Dimension>("fenceDensity"),
            shape: { type: "box", width: run, height: rise, depth: scaled(2, wire) },
          },
          {
            id: `${name}Mesh`,
            color: colors.steel,
            drawn: true,
            shape: squareNet<Dimension>({
              corners: [
                // The outermost wires end with the fence, clear of the court and the walls.
                { x: rim, y: rim },
                { x: difference(run, rim), y: rim },
                { x: difference(run, rim), y: difference(rise, rim) },
                { x: rim, y: difference(rise, rim) },
              ],
              pitch: quantity<Dimension>("mesh"),
              twine: wire,
              lap: wire,
            }),
          },
        ];
      }),
    ],
    // The net's halves share a string, and their highest runs along the band's edge.
    fits: [{ parts: ["netBand", ...halves.map(({ name }) => name)], depth: scaled(0.5, twine) }],
    connections: [
      { parent: { part: null }, child: { part: "net" } },
      ...halves.map(
        ({ name }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null },
          child: { part: name },
        }),
      ),
      { parent: { part: null }, child: { part: "netBand" } },
      {
        // The posts' outer sides are the sides of the court.
        parent: { part: null, offset: { x: side } },
        child: { part: "leftNetPost", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: null, offset: { x: scaled(-1, side) } },
        child: { part: "rightNetPost", align: { x: "min", y: "min" } },
      },
      ...backs.map(
        ({ name, toward, face }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { z: scaled(toward, end) } },
          child: { part: name, align: { y: "min", z: face } },
        }),
      ),
      ...sides.flatMap(
        (
          { name, across, toward, inner, back, front },
        ): Node<IAutoMovieModelConnection>[] => [
          {
            parent: {
              part: null,
              offset: { x: scaled(across, side), z: scaled(toward, end) },
            },
            child: {
              part: `${name}High`,
              align: { x: inner, y: "min", z: back },
            },
          },
          {
            // The lower panel follows on from the high one's far end.
            parent: {
              part: `${name}High`,
              align: { x: inner, y: "min", z: front },
            },
            child: {
              part: `${name}Low`,
              align: { x: inner, y: "min", z: back },
            },
          },
        ],
      ),
      ...posts.map(
        ({ name, across, x, z }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { x, z } },
          child: {
            part: name,
            align: { x: across === 1 ? "min" : "max", y: "min" },
          },
        }),
      ),
      ...fences.flatMap((
        { name, x, z, turn, low },
      ): Node<IAutoMovieModelConnection>[] => {
        const parent = {
          part: null,
          offset: { x, y: low, z },
          turn: { y: turn },
        } as const;
        return [
          { parent, child: { part: name, align: { x: "min", y: "min" } } },
          { parent, child: { part: `${name}Mesh` } },
        ];
      }),
    ],
    relations: [
      {
        type: "apart",
        things: posts.map(({ name }) => name),
        from: [...posts, ...fences].map(({ name }) => name),
      },
    ],
    sites: touching([
      { id: "net", at: { part: null, offset: { y: net } } },
      {
        id: "end",
        at: { part: null, offset: { z: scaled(-1, end) } },
      },
      { id: "far", at: { part: null, offset: { z: end } } },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "glass" },
  };
}
type Dimension = AutoMovieArchetypePadelCourt.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** One upright rectangle of fence, from its lower corner. */
interface IFence {
  name: string;
  x: Bind<number>;
  z: Bind<number>;
  /** Degrees about the vertical: 0 runs along +X and -90 along +Z. */
  turn: 0 | -90;
  run: Bind<number>;
  low: Bind<number>;
  high: Bind<number>;
}
