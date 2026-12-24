import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntil } from "../rig-ties/shutUntil";
import { flexingDeck } from "./flexingDeck";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A deck through seven sections, waisted in a curve and turned up at both ends,
 * with a pad, a highback and a hinged strap for each foot. The nose is toward
 * -Z.
 */
export function declareSnowboard(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSnowboard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnowboard.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.snowboard, ...params.colors };
  const length = quantity<Dimension>("length");
  const waist = quantity<Dimension>("waist");
  const hip = quantity<Dimension>("hip");
  const tip = quantity<Dimension>("tip");
  const rise = quantity<Dimension>("rise");
  const thickness = quantity<Dimension>("thickness");
  const padDepth = quantity<Dimension>("padDepth");
  const strap = quantity<Dimension>("strapThickness");
  const half = scaled(0.5, length);
  // Where the snow is met before and behind.
  const run = difference(half, quantity<Dimension>("endLength"));
  const section = (
    z: Bind<number>,
    width: Bind<number>,
    y: Bind<number>,
  ): Bind<readonly IAutoMovieModelPoint[]> => {
    const left = scaled(-0.5, width);
    const right = scaled(0.5, width);
    const top = sum(y, thickness);
    return [
      { x: left, y, z },
      { x: right, y, z },
      { x: right, y: top, z },
      { x: left, y: top, z },
    ];
  };
  // The sidecut is a parabola with its vertex at the waist, so half way to a hip
  // a quarter of it has gone.
  const halfway = sum(scaled(0.75, waist), scaled(0.25, hip));
  // The rider faces +X, or -X when goofy, so the heels lie on the other side.
  const goofy: boolean = params.goofy === true;
  const heel = goofy ? "max" : "min";
  const bindings = [
    {
      name: "frontBinding",
      side: "front",
      z: scaled(-0.5, quantity<Dimension>("stance")),
    },
    {
      name: "rearBinding",
      side: "rear",
      z: scaled(0.5, quantity<Dimension>("stance")),
    },
  ] as const;
  const arch = (
    inside: Bind<number>,
    from: number,
    to: number,
  ): Bind<IAutoMovieModelOutlinePoint> => ({
    center: { x: 0, y: 0 },
    radii: {
      x: difference(scaled(0.5, padDepth), inside),
      y: difference(quantity<Dimension>("instep"), inside),
    },
    from,
    to,
    segments: STRAP_EDGES,
  });
  const flexing = params.flex === undefined ? null : flexingDeck<Dimension>({
    part: "deck",
    length,
    flex: quantity<Dimension>("flex"),
    middle: 0,
    stiff: sum(quantity<Dimension>("stance"), padDepth),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "snowboard",
    name: "snowboard",
    draw,
    ...(flexing && { bends: [flexing.bend] }),
    parts: [
      {
        id: "deck",
        color: colors.deck,
        shape: {
          type: "loft",
          outer: [
            section(scaled(-1, half), tip, rise),
            section(scaled(-1, run), hip, 0),
            section(scaled(-0.5, run), halfway, 0),
            section(0, waist, 0),
            section(scaled(0.5, run), halfway, 0),
            section(run, hip, 0),
            section(half, tip, rise),
          ],
        },
      },
      ...bindings.flatMap(({ name, side }) => [
        {
          id: name,
          color: colors.pads,
          shape: {
            type: "box" as const,
            width: waist,
            height: quantity<Dimension>("padHeight"),
            depth: padDepth,
          },
        },
        {
          id: `${side}-highback`,
          color: colors.straps,
          shape: {
            type: "box" as const,
            width: quantity<Dimension>("backThickness"),
            height: quantity<Dimension>("backHeight"),
            depth: padDepth,
          },
        },
        {
          // A band over the instep between two half ellipses.
          id: `${side}-strap`,
          color: colors.straps,
          shape: {
            type: "extrusion" as const,
            outer: [arch(0, 0, 180), arch(strap, 180, 0)],
            depth: quantity<Dimension>("strapWidth"),
          },
        },
      ]),
    ],
    connections: bindings.flatMap(({ name, side, z }) => [
      {
        parent: { part: "deck", offset: { y: thickness, z } },
        child: { part: name, align: { y: "min" as const } },
      },
      {
        parent: { part: name, align: { x: heel, y: "max" } as const },
        child: { part: `${side}-highback`, align: { x: heel, y: "min" } as const },
      },
      {
        // The band's own X runs along the board and its depth across it.
        parent: { part: name, align: { y: "max" as const }, turn: { y: 90 } },
        child: { part: `${side}-strap`, align: { y: "min" as const } },
      },
    ]),
    joints: bindings.map(({ name, side }) => ({
      // Hinged where the strap meets the pad's rear edge.
      id: `${side}Strap` as const,
      kind: "hinge" as const,
      at: {
        part: name,
        align: { y: "max" as const, z: "max" as const },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: quantity<Dimension>("opening"),
      carries: [`${side}-strap`],
      rides: null,
    })),
    // The ratchet of each buckle holds its closed strap.
    rig: {
      channels: [
        ...bindings.map(({ side }) => releaseChannel(`${side}Buckle`)),
        ...(flexing ? [flexing.channel] : []),
      ],
      couplings: bindings.map(({ side }) => shutUntil<Dimension>(`${side}Strap`, `${side}Buckle`, 0)),
    },
    sites: touching([
      {
        id: "top",
        at: { part: "deck", offset: { y: thickness } },
        width: waist,
        depth: scaled(2, run),
      },
      ...bindings.map(({ name }) => ({
        id: name,
        at: { part: name, align: { y: "max" as const } },
        width: waist,
        depth: padDepth,
      })),
      {
        id: "leftEdge",
        at: { part: "deck", offset: { x: scaled(-0.5, waist) } },
      },
      {
        id: "rightEdge",
        at: { part: "deck", offset: { x: scaled(0.5, waist) } },
      },
    ]),
    relations: [
      { type: "apart", things: ["frontBinding"], from: ["rearBinding"] },
      // Closed or swung open, a strap keeps clear of its highback.
      ...bindings.map(({ side }) => ({
        type: "apart" as const,
        things: [`${side}-strap`],
        from: [`${side}-highback`],
      })),
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeSnowboard.Dimension;

type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

/** Straight edges a strap's half ellipse is drawn with. */
const STRAP_EDGES: number = 16;
