import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandcuffs } from "../../models/props/equipment/AutoMovieArchetypeHandcuffs";
import { HANDCUFFS_BANDS } from "./HANDCUFFS_BANDS";
import { HANDCUFFS_MODELS } from "./HANDCUFFS_MODELS";
import { HANDCUFFS_UNITS } from "./HANDCUFFS_UNITS";

/**
 * A pair of chain handcuffs lying flat, both cuffs closed. Each cuff is a lock
 * box at the chain's end, a fixed double strand round its `-Z` half and a single
 * strand round its `+Z` half that swings on a pivot opposite the box.
 */
export function createHandcuffsArchetype(
  params: AutoMovieArchetypeHandcuffs.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandcuffs.Affordance,
  AutoMovieArchetypeHandcuffs.Dimension
> {
  const chain = { dimension: "chain" } as const;
  const mass = { dimension: "mass" } as const;
  const strand = { dimension: "strand" } as const;
  const link = { dimension: "link" } as const;
  const boxHeight = { dimension: "boxHeight" } as const;
  const boxWidth = { dimension: "boxWidth" } as const;
  const boxLength = { dimension: "boxLength" } as const;
  const perimeter = { dimension: "perimeter" } as const;
  const bore = { operator: "/", left: perimeter, right: 2 * Math.PI } as const;
  const ring = { operator: "+", left: bore, right: strand } as const;
  const pivot = { operator: "+", left: bore, right: ring } as const;
  const middle = { operator: "*", left: 0.5, right: chain } as const;
  const negativeBore = { operator: "*", left: -1, right: bore } as const;
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured hardware span.",
  } as const;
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
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeHandcuffs.Dimension> => ({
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
      radius: strand,
      round: true,
    },
    color: NICKEL,
  });
  return {
    type: "model", id: params.id ?? "handcuffs", location: params.location,
    name: "handcuffs",
    draw: {
      family: "handcuffs",
      units: HANDCUFFS_UNITS,
      seed,
      fixed: params,
      bands: HANDCUFFS_BANDS,
      limits: { strand: span, link: span, boxHeight: span, boxWidth: span, boxLength: span },
      choices: {
        model: {
          value: params.model,
          options: {
            "700C": { figures: HANDCUFFS_MODELS["700C"], limits: { chain: span } },
            "700C-6X": { figures: HANDCUFFS_MODELS["700C-6X"] },
          },
        },
      },
      laws: {
        length: {
          operator: "+", left: chain,
          right: { operator: "*", left: 2, right: {
            operator: "+", left: boxLength, right: { operator: "*", left: 2, right: ring },
          } },
        },
      },
      constraints: [
        { terms: { length: 1, maximumLength: -1 }, maximum: 0, reason: "The pair fits the measured overall length." },
        { terms: { boxHeight: 1, strand: -2 }, minimum: 0, reason: "Both strands clear the supporting plane." },
        { terms: { boxHeight: 1, link: -2 }, minimum: 0, reason: "The chain clears the supporting plane." },
      ],
    },
    parts: cuffs.flatMap(({ box, double, single }) => [
      half(double, 180, 360),
      half(single, 0, 180),
      {
        id: box,
        shape: {
          type: "box",
          width: boxLength,
          height: boxHeight,
          depth: boxWidth,
        },
        color: "#9ea3a9",
      },
    ]),
    connections: cuffs.flatMap(
      ({ box, double, single, sign, near, far }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeHandcuffs.Dimension>[] => [
        {
          parent: { part: null, offset: { x: { operator: "*", left: -sign, right: middle } } },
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
      }): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<AutoMovieArchetypeHandcuffs.Affordance>, AutoMovieArchetypeHandcuffs.Dimension> => ({
        id: swing,
        kind: "hinge",
        // A positive travel swings the toothed end out of the box toward +Z.
        at: {
          part: box,
          align: { x: far },
          offset: { x: { operator: "*", left: -sign, right: pivot } },
          facing: {
            out: { x: 0, y: -sign, z: 0 },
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeHandcuffs.Affordance>, AutoMovieArchetypeHandcuffs.Dimension> => ({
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
        at: { part: null, offset: { y: { operator: "*", left: 0.5, right: boxHeight } } },
        grip: "power",
        aperture: { operator: "*", left: 2, right: link },
        length: chain,
      },
    ],
    lines: [
      {
        id: "chain",
        from: { part: "wornBox", align: { x: "max" } },
        to: { part: "linkedBox", align: { x: "min" } },
        radius: link,
        length: chain,
        color: NICKEL,
      },
    ],
    physics: { mass, material: "steel" },
  };
}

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
