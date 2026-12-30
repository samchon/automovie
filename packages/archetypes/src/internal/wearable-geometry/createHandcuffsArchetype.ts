import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandcuffs } from "../../models/props/equipment/AutoMovieArchetypeHandcuffs";
import { quotient } from "../authored-measures/quotient";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { HANDCUFFS_BANDS } from "./HANDCUFFS_BANDS";
import { HANDCUFFS_BUILD } from "./HANDCUFFS_BUILD";
import { HANDCUFFS_COLORS } from "./HANDCUFFS_COLORS";
import { HANDCUFFS_MODELS } from "./HANDCUFFS_MODELS";
import { HANDCUFFS_REFERENCE } from "./HANDCUFFS_REFERENCE";
import { HANDCUFFS_UNITS } from "./HANDCUFFS_UNITS";

type Affordance = AutoMovieArchetypeHandcuffs.Affordance;
type Dimension = AutoMovieArchetypeHandcuffs.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The straight pieces that draw each strand. */
const PIECES: number = 6;

/** The two cuffs; each lock box's `near` side holds the chain. */
const CUFFS = [
  {
    box: "wornBox",
    double: "wornDouble",
    under: "wornDoubleUnder",
    single: "wornSingle",
    pin: "wornPivot",
    swing: "swing",
    wear: "wear",
    keyhole: "keyhole",
    key: "wornKey",
    sign: 1,
    near: "max",
    far: "min",
  },
  {
    box: "linkedBox",
    double: "linkedDouble",
    under: "linkedDoubleUnder",
    single: "linkedSingle",
    pin: "linkedPivot",
    swing: "linkedSwing",
    wear: "linkedWear",
    keyhole: "linkedKeyhole",
    key: "linkedKey",
    sign: -1,
    near: "min",
    far: "max",
  },
] as const;

/**
 * A pair of chain handcuffs lying flat, both cuffs closed. Each cuff is a lock
 * box at the chain's end, two fixed strands one over the other round its `-Z`
 * half and a single strand round its `+Z` half that swings on a pin opposite the
 * box, through the slot of the box and between the fixed two.
 *
 * While its toothed end is in the box, the single strand turns inward alone, tooth
 * by tooth, until the key lifts the pawl. Out of the box it turns both ways.
 */
export function createHandcuffsArchetype(
  { location, id, model, build, colors: chosen, ...stated }: AutoMovieArchetypeHandcuffs.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { tooth } = { ...HANDCUFFS_BUILD, ...build };
  const colors = { ...HANDCUFFS_COLORS, ...chosen };
  const chain = quantity<Dimension>("chain");
  const strand = quantity<Dimension>("strand");
  const link = quantity<Dimension>("link");
  const boxHeight = quantity<Dimension>("boxHeight");
  const boxWidth = quantity<Dimension>("boxWidth");
  const boxLength = quantity<Dimension>("boxLength");
  const slotDepth = quantity<Dimension>("slotDepth");
  const bore = {
    operator: "/",
    left: quantity<Dimension>("perimeter"),
    right: scaled<never>(2, Math.PI),
  } as const;
  const ring = sum<Dimension>(bore, strand);
  const pivot = sum<Dimension>(bore, ring);
  const slot = sum<Dimension>(strand, quantity<Dimension>("play"));
  const high = scaled<Dimension>(0.5, boxHeight);
  // The two fixed strands fill what the slot leaves of the box's height.
  const cheek = scaled<Dimension>(0.5, difference<Dimension>(high, slot));
  // A pair weighed by its author is none of the maker's models.
  const own = stated.mass !== undefined;
  /** A length from a lock box's far side out into its cuff. */
  const out = (sign: 1 | -1, length: Bind): Bind =>
    scaled<Dimension>(scaled<never>(-1, sign), length);
  const half = (
    name: string,
    radius: Bind,
    from: number,
    to: number,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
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
      radius,
      round: true,
    },
    color: colors.strands,
  });
  /** A lock box seen from the side, its slot open toward the cuff. */
  const lock = (sign: 1 | -1): { x: Bind; y: Bind }[] => {
    const mouth = scaled<Dimension>(scaled<never>(-0.5, sign), boxLength);
    const back = scaled<Dimension>(scaled<never>(0.5, sign), boxLength);
    const floor = sum<Dimension>(mouth, scaled<Dimension>(sign, slotDepth));
    const low = scaled<Dimension>(-1, high);
    const under = scaled<Dimension>(-1, slot);
    const outline: { x: Bind; y: Bind }[] = [
      { x: mouth, y: low },
      { x: back, y: low },
      { x: back, y: high },
      { x: mouth, y: high },
      { x: mouth, y: slot },
      { x: floor, y: slot },
      { x: floor, y: under },
      { x: mouth, y: under },
    ];
    return sign === 1 ? outline : outline.reverse();
  };
  return {
    type: "model",
    id: id ?? "handcuffs",
    location,
    name: "handcuffs",
    draw: withReference<Dimension>(
      {
        family: "handcuffs",
        units: HANDCUFFS_UNITS,
        seed,
        fixed: stated,
        bands: HANDCUFFS_BANDS,
        limits: {
          ...(own
            ? {
                ...authoredLimits<Dimension>(HANDCUFFS_UNITS, {
                  chain: "The chain joins the two lock boxes.",
                  mass: "The pair has a mass.",
                }),
              }
            : {}),
          ...authoredLimits<Dimension>(HANDCUFFS_UNITS, {
            strand: "The strand has a thickness.",
            link: "The chain has a thickness.",
            boxHeight: "The lock box has a height.",
            boxWidth: "The lock box has a width.",
            boxLength: "The lock box has a length.",
          }),
          ...authoredLimits<Dimension>(HANDCUFFS_UNITS, {
            slotDepth: "The strand enters the lock box.",
          }),
          opening: angleLimit(0, 360, "The strand swings at most once round its pin."),
          tightening: angleLimit(0, 90, "The strand closes on a wrist, not on itself."),
        },
        ...(own
          ? {}
          : {
              choices: {
                model: {
                  value: model,
                  options: {
                    "700C": {
                      figures: HANDCUFFS_MODELS["700C"],
                      limits: {
                        chain: authoredLimit<Dimension>("m", "The chain joins the two lock boxes."),
                      },
                    },
                    "700C-6X": { figures: HANDCUFFS_MODELS["700C-6X"] },
                  },
                },
              },
            }),
        laws: {
          length: sum<Dimension>(
            chain,
            scaled<Dimension>(2, sum<Dimension>(boxLength, scaled<Dimension>(2, ring))),
          ),
          ...(own ? { maximumLength: scaled<Dimension>(1, quantity<Dimension>("length")) } : {}),
          slotDepth: scaled<Dimension>(0.7, boxLength),
        },
        constraints: [
          ...(own
            ? []
            : [
                {
                  terms: { length: 1, maximumLength: -1 },
                  maximum: 0,
                  reason: "The pair fits the measured overall length.",
                },
              ]),
          {
            terms: { boxHeight: 1, strand: -2, play: -2 },
            minimum: 0,
            reason: "The fixed strands lie above and below the swinging one.",
          },
          {
            terms: { boxHeight: 1, link: -2 },
            minimum: 0,
            reason: "The chain clears the supporting plane.",
          },
          {
            terms: { boxLength: 1, slotDepth: -1 },
            minimum: 0,
            reason: "The slot ends inside the lock box.",
          },
        ],
      },
      HANDCUFFS_REFERENCE,
    ),
    parts: CUFFS.flatMap(
      (
        { box, double, under, single, pin, sign, far },
      ): Node<IAutoMovieModelElement>[] => [
        half(double, cheek, 180, 360),
        half(under, cheek, 180, 360),
        half(single, strand, 0, 180),
        {
          id: box,
          shape: { type: "extrusion", outer: lock(sign), depth: boxWidth },
          color: colors.boxes,
        },
        {
          id: pin,
          shape: {
            type: "strut",
            radius: strand,
            from: { part: box, align: { x: far, y: "min" }, offset: { x: out(sign, pivot) } },
            to: { part: box, align: { x: far, y: "max" }, offset: { x: out(sign, pivot) } },
          },
          color: colors.strands,
        },
      ],
    ),
    connections: CUFFS.flatMap(
      (
        { box, double, under, single, sign, near, far },
      ): Node<IAutoMovieModelConnection>[] => [
        {
          parent: { part: null, offset: { x: scaled<Dimension>(scaled<never>(-0.5, sign), chain) } },
          child: { part: box, align: { x: near, y: "min" } },
        },
        ...(
          [
            [double, sum<Dimension>(slot, cheek)],
            [under, scaled<Dimension>(-1, sum<Dimension>(slot, cheek))],
            [single, 0],
          ] as const
        ).map(([part, y]) => ({
          parent: {
            part: box,
            align: { x: far },
            offset: { x: out(sign, bore), y },
            turn: { x: 90 },
          },
          child: { part },
        })),
      ],
    ),
    joints: CUFFS.map(
      (
        { box, single, swing, sign, far },
      ): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: swing,
        kind: "hinge",
        // A positive travel swings the toothed end out of the box toward +Z.
        at: {
          part: box,
          align: { x: far },
          offset: { x: out(sign, pivot) },
          facing: {
            out: { x: 0, y: -sign, z: 0 },
            along: { x: sign, y: 0, z: 0 },
          },
        },
        travel: quantity<Dimension>("opening"),
        reverse: quantity<Dimension>("tightening"),
        carries: [single],
      }),
    ),
    sites: touching([
      ...CUFFS.flatMap(
        (
          { box, wear, keyhole, sign, far },
        ): Node<IAutoMovieModelSite<Affordance>>[] => [
          {
            id: wear,
            at: {
              part: box,
              align: { x: far },
              offset: { x: out(sign, bore), z: scaled<Dimension>(-1, bore) },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: sign, y: 0, z: 0 },
              },
            },
          },
          {
            id: keyhole,
            at: {
              part: box,
              align: { y: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: sign, y: 0, z: 0 },
              },
            },
          },
        ],
      ),
      {
        id: "grip",
        symmetry: "round",
        at: { part: null, offset: { y: high } },
        aperture: scaled<Dimension>(2, link),
        length: chain,
      },
    ]),
    relations: CUFFS.map(
      (
        { box, double, under, single },
      ): Node<IAutoMovieModelRelation<Affordance>> => ({
        type: "apart",
        things: [single],
        from: [box, double, under],
      }),
    ),
    fits: CUFFS.flatMap(({ box, double, under, single, pin }) => [
      {
        parts: [pin, double, under, single],
        depth: { operator: "max" as const, left: strand, right: cheek },
      },
      {
        parts: [box, double, under],
        depth: {
          operator: "min" as const,
          left: sum(strand, cheek),
          right: scaled(2, cheek),
        },
      },
    ]),
    lines: [
      {
        id: "chain",
        from: { part: "wornBox", align: { x: "max" } },
        to: { part: "linkedBox", align: { x: "min" } },
        radius: link,
        length: chain,
        color: colors.chain,
      },
    ],
    rig: {
      symmetries: sidesAlike([
        ["wear", "linkedWear"],
        ["keyhole", "linkedKeyhole"],
        ["swing", "linkedSwing"],
        ["wornKey", "linkedKey"],
      ]),
      channels: CUFFS.map(({ key }) => ({
        id: key,
        unit: "share" as const,
        range: { least: 0, most: 1 },
        rest: 0,
      })),
      couplings: CUFFS.map(({ swing, key }) => {
        // From the tightest place to the one where the toothed end leaves the slot.
        const held = {
          least: scaled<Dimension>(-1, quantity<Dimension>("tightening")),
          most: scaled<Dimension>(quotient<never>(180, Math.PI), {
            operator: "/",
            left: slotDepth,
            right: pivot,
          }),
        };
        return {
          type: "sum" as const,
          id: `${swing}Pawl`,
          terms: [{ coordinate: { of: swing }, factor: 1 }],
          range: held,
          while: [
            { coordinate: { of: swing }, range: held },
            { coordinate: { of: key }, range: { least: 0, most: 0 } },
          ],
          oneWay: { toward: "smaller" as const, pitch: tooth },
        };
      }),
    },
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
