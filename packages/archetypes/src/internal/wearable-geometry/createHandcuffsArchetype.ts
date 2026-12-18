import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHandcuffs } from "../../props/equipment/AutoMovieArchetypeHandcuffs";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { HANDCUFFS_BANDS } from "./HANDCUFFS_BANDS";
import { HANDCUFFS_CUFF_LENGTH } from "./HANDCUFFS_CUFF_LENGTH";
import { HANDCUFFS_MODELS } from "./HANDCUFFS_MODELS";
import { HANDCUFFS_UNITS } from "./HANDCUFFS_UNITS";

/**
 * A pair of chain handcuffs lying flat, both cuffs closed. Each cuff is a lock
 * box at the chain's end, a fixed double strand round its `-Z` half and a single
 * strand round its `+Z` half that swings on a pivot opposite the box.
 */
export function createHandcuffsArchetype(
  params: AutoMovieArchetypeHandcuffs.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHandcuffs.Affordance,
  AutoMovieArchetypeHandcuffs.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHandcuffs.Dimension,
    { model: AutoMovieArchetypeHandcuffs.Model }
  >({
    family: "handcuffs",
    units: HANDCUFFS_UNITS,
    seed,
    fixed: params,
    bands: HANDCUFFS_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          "700C": { figures: HANDCUFFS_MODELS["700C"] },
          "700C-6X": { figures: HANDCUFFS_MODELS["700C-6X"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { perimeter, chain, mass } = dimensions.value.values as Readonly<
    Record<"perimeter" | "chain" | "mass", number>
  >;
  const bore: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / (2 * Math.PI), powers: { perimeter: 1 } }] },
    { perimeter },
  );
  // The strands' centrelines lie a strand's radius outside the bore, the pivot
  // across the ring from the lock box, and each box half the chain from the
  // middle.
  const ring: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { bore: 1 } }, { factor: STRAND }] },
    { bore },
  );
  const pivot: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 2, powers: { bore: 1 } }, { factor: STRAND }] },
    { bore },
  );
  const middle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { chain: 1 } }] },
    { chain },
  );
  // The pair's length: the chain and, at each end, a ring across its outside
  // and its lock box.
  const length: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { chain: 1 } },
        { factor: 4, powers: { bore: 1 } },
        { factor: 4 * STRAND + 2 * BOX_LENGTH },
      ],
    },
    { chain, bore },
  );
  const negativeBore: number = sumArchetypeTerms([-1, bore]);
  const cuffs = [
    {
      box: "wornBox",
      double: "wornDouble",
      single: "wornSingle",
      swing: "swing",
      wear: "wear",
      sign: 1,
      near: "max",
      far: "min",
    },
    {
      box: "linkedBox",
      double: "linkedDouble",
      single: "linkedSingle",
      swing: "linkedSwing",
      wear: "linkedWear",
      sign: -1,
      near: "min",
      far: "max",
    },
  ] as const;
  const half = (
    id: string,
    from: number,
    to: number,
  ): IAutoMovieModelElement => ({
    id,
    shape: {
      type: "path",
      points: [
        {
          center: { x: 0, y: 0 },
          radii: { x: ring, y: ring },
          from,
          to,
          segments: PIECES,
        },
      ],
      radius: STRAND,
      round: true,
    },
    color: NICKEL,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "handcuffs",
    dimensions: dimensions.value,
    derived: { length },
    parts: cuffs.flatMap(({ box, double, single }) => [
      half(double, 180, 360),
      half(single, 0, 180),
      {
        id: box,
        shape: {
          type: "box",
          width: BOX_LENGTH,
          height: BOX_HEIGHT,
          depth: BOX_WIDTH,
        },
        color: "#9ea3a9",
      },
    ]),
    connections: cuffs.flatMap(
      ({ box, double, single, sign, near, far }): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { x: sumArchetypeTerms([-1, sign, middle]) } },
          child: { part: box, align: { x: near, y: "min" } },
        },
        ...[double, single].map((part) => ({
          parent: {
            part: box,
            align: { x: far },
            offset: { x: sign === 1 ? negativeBore : bore },
            turn: { x: 90 },
          },
          child: { part },
        })),
      ],
    ),
    joints: cuffs.map(
      ({
        box,
        single,
        swing,
        sign,
        far,
      }): IAutoMovieModelJoint<AutoMovieArchetypeHandcuffs.Affordance> => ({
        id: swing,
        kind: "hinge",
        // A positive travel swings the toothed end out of the box toward +Z.
        at: {
          part: box,
          align: { x: far },
          offset: { x: sumArchetypeTerms([-1, sign, pivot]) },
          facing: {
            out: { x: 0, y: sumArchetypeTerms([-1, sign]), z: 0 },
            along: { x: sign, y: 0, z: 0 },
          },
        },
        travel: OPENING,
        carries: [single],
      }),
    ),
    sites: [
      ...cuffs.map(
        ({
          box,
          wear,
          sign,
          far,
        }): IAutoMovieModelSite<AutoMovieArchetypeHandcuffs.Affordance> => ({
          id: wear,
          kind: "socket",
          at: {
            part: box,
            align: { x: far },
            offset: { x: sign === 1 ? negativeBore : bore, z: negativeBore },
            facing: {
              out: { x: 0, y: 0, z: 1 },
              along: { x: sign, y: 0, z: 0 },
            },
          },
        }),
      ),
      {
        id: "hold",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: BOX_HEIGHT / 2 } },
        grip: "power",
        aperture: 2 * LINK,
        length: chain,
      },
    ],
    lines: [
      {
        id: "chain",
        from: { part: "wornBox", align: { x: "max" } },
        to: { part: "linkedBox", align: { x: "min" } },
        radius: LINK,
        length: chain,
        color: NICKEL,
      },
    ],
    physics: { mass, material: "steel" },
  });
}

/** The strands' radius, metres: an estimate of strands 7 mm thick. */
const STRAND: number = 0.0035;

/** The lock box's height along the ring's axis, metres: an estimate. */
const BOX_HEIGHT: number = 0.012;

/** The lock box's width across the pair, metres: an estimate. */
const BOX_WIDTH: number = 0.028;

/**
 * The lock box's length along the pair, metres: what the widest ring leaves of
 * the cuff's read length.
 */
const BOX_LENGTH: number =
  HANDCUFFS_CUFF_LENGTH -
  HANDCUFFS_BANDS.perimeter.maximum / Math.PI -
  2 * STRAND;

/** The chain's radius, metres: an estimate of links 6 mm across. */
const LINK: number = 0.003;

/** The straight pieces that draw each strand. */
const PIECES: number = 6;

/**
 * The single strand's widest swing, degrees: laid straight out from the pivot.
 * The real strand swings on through the double strand, which this one does not
 * part for.
 */
const OPENING: number = 180;

/** The nickel finish. */
const NICKEL: string = "#c8ccd1";
