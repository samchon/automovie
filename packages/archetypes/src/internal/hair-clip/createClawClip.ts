import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

type Dimension = AutoMovieArchetypeHairClip.Dimension;
type Affordance = AutoMovieArchetypeHairClip.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Half the height of the ring that the closed teeth make, as a share. */
const LOOP = 0.3;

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
  const rise = scaled(LOOP, height);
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
      ({ side, sign, teeth, arc, beam, lies }): Node<IAutoMovieModelElement>[] => [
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
            width: scaled(0.6, depth),
            thickness,
            from: { part: null, offset: { x: scaled(sign, tube), y: hinge } },
            to: {
              part: null,
              offset: { x: scaled(0.25 * sign, width), y: height },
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
      // A squeezed wing carries its inner upper edge toward the middle. What is
      // left of the edge's distance is `wingAcross` less `wingBack`.
      laws: {
        jawLean: { operator: "-", left: 90, right: quantity("jawAngle") },
        wingRise: difference(height, hinge),
        wingAcross: {
          type: "projection",
          length: "width",
          angle: "jawAngle",
        },
        wingBack: {
          type: "projection",
          length: "wingRise",
          angle: "jawLean",
        },
      },
      // @todo Waits for the engine's statement that two parts stay clear of one
      // another in every position of their joints. Then it replaces the row on
      // the squeezed wings and the one on the teeth.
      constraints: [
        {
          terms: { wingAcross: 0.25, wingBack: -1 },
          minimum: 0,
          reason: "The squeezed wings turn no further than to meet.",
        },
        {
          terms: { width: 0.25, thickness: -1 },
          minimum: 0,
          reason: "The wings stand apart, so that a hand can squeeze them.",
        },
        {
          terms: { height: 1 - 2 * LOOP, thickness: -1.5 },
          minimum: 0,
          reason: "The wings rise above the hinge.",
        },
        {
          terms: { depth: 0.2, thickness: -1 },
          minimum: 0,
          reason: "The teeth of one jaw pass between those of the other.",
        },
      ],
    },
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
    sites: [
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
          width: scaled(0.6, depth),
          depth: scaled(0.5 - LOOP, height),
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
    ],
    physics: { mass: quantity("mass"), material: "plastic" },
  };
}
