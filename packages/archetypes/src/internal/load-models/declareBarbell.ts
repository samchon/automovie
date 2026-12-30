import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BARBELL_NAMES } from "./BARBELL_NAMES";
import { LOAD_COLORS } from "./LOAD_COLORS";

/**
 * A steel bar with a sleeve at each end and the discs loaded on them.
 *
 * The shaft and the sleeves weigh `mass` together and each side's discs weigh
 * `load`, so the whole weighs their sum, which the compiler reports as the `mass`
 * dimension.
 *
 * A bar with a whip bends as far as its channel says. It is held by the hands and
 * loaded beyond them, so its curvature is even between the hands and falls straight
 * to nothing at each inner collar. The sleeves go along with the ends of the shaft.
 */
export function declareBarbell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBarbell.Dimension>,
  params: AutoMovieArchetypeBarbell.IParams,
  loaded: IAutoMovieModelDeclaration.IExpression<never>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const colors = { ...LOAD_COLORS.barbell, ...params.colors };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const grip = { dimension: "grip" } as const;
  const hand = { dimension: "hand" } as const;
  const load = { dimension: "load" } as const;
  const disc = { dimension: "disc" } as const;
  const stack = { dimension: "stack" } as const;
  type Dimension = AutoMovieArchetypeBarbell.Dimension;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeBarbell.Affordance>, Dimension
  >;
  type Anchor = IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension>;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const between = quantity<Dimension>("between");
  const sleeveRadius = scaled(0.5, quantity<Dimension>("sleeve"));
  /** From the bar's middle to the face its discs sit against. */
  const face = sum(scaled(0.5, between), quantity<Dimension>("shoulder"));
  const sides = [
    {
      name: "left",
      site: "leftGrip",
      sleeve: "leftSleeveMount",
      spin: "spinLeft",
      end: "leftEnd",
      side: 1,
    },
    {
      name: "right",
      site: "rightGrip",
      sleeve: "rightSleeveMount",
      spin: "spinRight",
      end: "rightEnd",
      side: -1,
    },
  ] as const;
  /** A place on the shaft, from its middle toward `+X`. */
  const along = (
    x: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): Anchor => ({
    part: "shaft",
    axes: "model",
    offset: { x },
  });
  const pieces: Part[] = [
    {
      id: "shaft", color: colors.shaft,
      shape: {
        type: "strut", radius,
        from: { part: null, offset: { x: scaled(-0.5, between) } },
        to: { part: null, offset: { x: scaled(0.5, between) } },
      },
    },
    ...sides.map(({ name, side }): Part => ({
      id: `sleeve-${name}`, color: colors.sleeves,
      shape: {
        type: "strut", radius: sleeveRadius,
        from: { part: null, offset: { x: scaled(scaled<Dimension>(side, 0.5), between) } },
        to: { part: null, offset: { x: { operator: "*", left: scaled<Dimension>(side, 0.5), right: length } } },
      },
    })),
  ];
  /** Where on the shaft a place from its middle toward `+X` lies, as a share. */
  const shareAt = (
    side: number,
  ): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
    operator: "/",
    left: scaled(0.5, sum(between, scaled(side, grip))),
    right: between,
  });
  const whip = quantity<Dimension>("whip");
  const rim = {
    inner: sleeveRadius,
    outer: { operator: "*", left: 0.5, right: disc },
  } as const;
  // The same condition selects the bearing's payload and the next plate seat.
  const mounts = [
    { enabled: { operator: "-", left: 1, right: loaded }, seat: face, discs: false },
    { enabled: loaded, seat: sum(face, stack), discs: true },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "barbell",
    name: params.kind === undefined ? "barbell" : BARBELL_NAMES[params.kind],
    draw,
    ...(params.whip !== undefined && {
      bends: [{
        id: "whipBend",
        part: "shaft",
        // A level round bar has its own X upward, so this lowers its two ends.
        about: { x: 0, y: 0, z: -1 },
        sag: whip,
        longest: scaled(0.125, between),
        halvings: 3,
        held: 0.5,
        form: [
          { at: 0, bend: 0 },
          { at: shareAt(-1), bend: 1 },
          { at: shareAt(1), bend: 1 },
          { at: 1, bend: 0 },
        ],
        by: { coordinate: { of: "whip" }, full: whip },
      }],
      rig: {
        channels: [{ id: "whip", unit: "m" as const, range: { least: scaled(-1, whip), most: whip }, rest: 0 }],
      },
    }),
    parts: [
      ...pieces,
      ...sides.map(({ name }): Part => ({
        enabled: loaded,
        id: `discs-${name}`, color: colors.discs, mass: load,
        shape: {
          type: "tube",
          stations: [{ ...rim, y: 0 }, { ...rim, y: stack }],
        },
      })),
    ],
    connections: sides.map(({ name, side }) => ({
      enabled: loaded,
      parent: {
        part: null, offset: { x: scaled(side, face) },
        turn: { z: scaled<Dimension>(-90, side) },
      },
      child: { part: `discs-${name}`, align: { y: "min" as const } },
    })),
    joints: sides.flatMap(({ name, spin, side }) =>
      mounts.map(({ enabled, discs }) => ({
        enabled,
        id: spin, kind: "hinge" as const, endless: true as const,
        at: {
          ...along(scaled(scaled<Dimension>(side, 0.5), between)),
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: sleeveRadius,
        strength: FREE_AXLE,
        carries: [`sleeve-${name}`, ...(discs ? [`discs-${name}`] : [])],
      })),
    ),
    sites: touching(sides.flatMap(({ site, sleeve, spin, end, side }): Site[] => [
      {
        id: site, symmetry: "round",
        at: {
          ...along(scaled(scaled<Dimension>(0.5, side), grip)),
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter, length: hand,
      },
      ...mounts.map(({ enabled, seat }): Site => ({
        enabled,
        id: sleeve,
        at: {
          part: null,
          offset: { x: scaled(side, seat) },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: scaled<Dimension>(-1, side) } },
        },
        radius: sleeveRadius,
        rides: spin,
      })),
      {
        id: end,
        at: {
          part: null,
          offset: { x: { operator: "*", left: scaled<Dimension>(side, 0.5), right: length } },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: scaled<Dimension>(-1, side) } },
        },
        radius: sleeveRadius,
        rides: null,
      },
    ])),
    relations: sides.map(({ name, sleeve }) => ({
      type: "inside" as const, things: [{ site: sleeve }], of: `sleeve-${name}`,
    })),
    physics: { shares: [{ parts: pieces.map(({ id }) => id), mass }], material: "steel" },
  };
}
