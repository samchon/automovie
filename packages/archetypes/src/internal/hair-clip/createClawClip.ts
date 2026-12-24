import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

type Dimension = AutoMovieArchetypeHairClip.Dimension;
type Affordance = AutoMovieArchetypeHairClip.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Colour and material of every moulded part. */
const LOOK = { color: "#6b3f2a", surface: "plastic" } as const;

/**
 * The two jaws, the left one toward `+X`. Their teeth stand at different places
 * along the hinge, as shares of its length, so that they pass between each
 * other. `lies` puts each wing on the outer side of its line.
 */
const JAWS = [
  {
    side: "Left",
    sign: 1,
    joint: "jawAngle",
    pinch: "pinchLeft",
    teeth: [-0.4, 0, 0.4],
    arc: { from: 90, to: -90 },
    beam: 45,
    lies: "above",
    outer: "max",
  },
  {
    side: "Right",
    sign: -1,
    joint: "jawAngleRight",
    pinch: "pinchRight",
    teeth: [-0.2, 0.2],
    arc: { from: 90, to: 270 },
    beam: 135,
    lies: "below",
    outer: "min",
  },
] as const;

/**
 * Two jaws on one hinge. Each is a wing above the hinge and a row of curved
 * teeth below it on the same side, so squeezing the wings together opens the
 * teeth.
 *
 * @todo Waits for a joint of the engine that states the turning force of a
 *   spring. Then `jawAngle` states the spring that shuts the jaws and the force
 *   a hand needs.
 */
export function createClawClip(
  params: AutoMovieArchetypeHairClip.IClawParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  const ring = quantity("ring");
  const wingWidth = quantity("wingWidth");
  const rise = scaled(0.5, ring);
  const centre = sum(tube, rise);
  const hinge = sum(centre, rise);
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "barrel",
      shape: {
        type: "strut",
        radius: tube,
        from: { part: null, offset: { y: hinge, z: scaled(-0.5, depth) } },
        to: { part: null, offset: { y: hinge, z: scaled(0.5, depth) } },
      },
      color: "#8a8d91",
      surface: "steel",
    },
    ...JAWS.flatMap(
      (
        { side, sign, teeth, arc, beam, lies },
      ): Node<IAutoMovieModelElement>[] => [
        ...teeth.map(
          (_, i): Node<IAutoMovieModelElement> => ({
            id: `tooth${side}${i}`,
            shape: {
              type: "path",
              radius: tube,
              round: true,
              points: [
                {
                  center: { x: 0, y: centre },
                  radii: { x: difference(scaled(0.5, width), tube), y: rise },
                  ...arc,
                  segments: 12,
                },
              ],
            },
            ...LOOK,
          }),
        ),
        {
          id: `beam${side}`,
          shape: {
            type: "strut",
            radius: tube,
            round: true,
            from: {
              part: `tooth${side}0`,
              station: { arc: 0, angle: beam },
            },
            to: {
              part: `tooth${side}${teeth.length - 1}`,
              station: { arc: 0, angle: beam },
            },
          },
          ...LOOK,
        },
        {
          id: `wing${side}`,
          shape: {
            type: "plate",
            width: wingWidth,
            thickness,
            from: { part: null, offset: { x: scaled(sign, tube), y: hinge } },
            to: {
              part: null,
              offset: { x: scaled(sign, quantity("wingSpread")), y: height },
            },
            across: { x: 0, y: 0, z: 1 },
            lies,
          },
          ...LOOK,
        },
      ],
    ),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "clawClip",
    name: "claw clip",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "clawClip", options: HAIR_CLIP_LIMITS } },
      laws: openLaws<Dimension>(params, {
        ring: scaled(0.6, height),
        wingWidth: scaled(0.6, depth),
        wingSpread: scaled(0.25, width),
      }),
      limits: statedLimits<Dimension>(params, HAIR_CLIP_UNITS, {
        ring: "The closed teeth make a ring.",
        wingWidth: "A wing has a width.",
        wingSpread: "The upper edges of the wings stand apart.",
      }),
      constraints: [
        {
          terms: { height: 1, ring: -1, thickness: -1.5 },
          minimum: 0,
          reason: "The wings rise above the hinge.",
        },
      ],
    },
    relations: [
      { type: "apart", things: ["wingLeft"], from: ["wingRight"] },
      {
        type: "apart",
        things: JAWS[0].teeth.map((_, i) => `toothLeft${i}`),
        from: JAWS[1].teeth.map((_, i) => `toothRight${i}`),
      },
    ],
    parts,
    connections: JAWS.flatMap(({ side, teeth }) =>
      teeth.map(
        (share, i): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { z: scaled(share, depth) } },
          child: { part: `tooth${side}${i}` },
        }),
      ),
    ),
    joints: JAWS.map(
      ({ side, sign, joint, teeth }): Node<
        IAutoMovieModelJoint<Affordance>
      > => ({
        id: joint,
        kind: "hinge",
        at: {
          part: null,
          offset: { y: hinge },
          facing: {
            out: { x: 0, y: 0, z: sign },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        ...(joint === "jawAngle"
          ? { travel: quantity("jawAngle") }
          : { follows: { type: "ratio", id: "jawAngle", ratio: 1 } }),
        carries: [
          `wing${side}`,
          `beam${side}`,
          ...teeth.map((_, i) => `tooth${side}${i}`),
        ],
        rides: null,
      }),
    ),
    sites: touching([
      ...JAWS.map(
        ({ side, sign, pinch, outer }): Node<
          IAutoMovieModelSite<Affordance>
        > => ({
          id: pinch,
          kind: "surface",
          direction: "normal",
          at: {
            part: `wing${side}`,
            align: { x: "center", y: outer, z: "center" },
            facing: {
              out: { x: 0, y: sign, z: 0 },
              along: { x: 1, y: 0, z: 0 },
            },
          },
          width: wingWidth,
          depth: scaled(0.5, difference(height, ring)),
        }),
      ),
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "plastic" },
  };
}
