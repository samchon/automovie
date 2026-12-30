import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { HAIR_CLIP_BUILDS } from "./HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "./HAIR_CLIP_COLORS";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { CLAW_CLIP_DRAW } from "./CLAW_CLIP_DRAW";

type Dimension = AutoMovieArchetypeHairClip.Dimension;
type Affordance = AutoMovieArchetypeHairClip.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * The two jaws, the left one toward `+X`. `lies` puts each wing on the outer side of
 * its line.
 */
const JAWS = [
  {
    side: "Left",
    sign: 1,
    joint: "jawAngle",
    pinch: "leftGrip",
    arc: { from: 90, to: -90 },
    beam: 45,
    lies: "above",
    outer: "max",
  },
  {
    side: "Right",
    sign: -1,
    joint: "jawAngleRight",
    pinch: "rightGrip",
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
 * A staging opens and shuts the jaws. The clip states no spring force.
 */
export function createClawClip(
  params: AutoMovieArchetypeHairClip.IClawParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build = { ...HAIR_CLIP_BUILDS.clawClip, ...params.build };
  const painted = { ...HAIR_CLIP_COLORS, ...params.colors };
  /** Colour and material of every moulded part. */
  const look = { color: painted.jaws, surface: "plastic" } as const;
  const jaws = JAWS.map((jaw) => ({
    ...jaw,
    teeth: jaw.side === "Left" ? build.leftTeeth : build.rightTeeth,
  }));
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  const barrel = scaled(scaled<never>(0.5, build.barrel), thickness);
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
        radius: barrel,
        from: { part: null, offset: { y: hinge, z: scaled(-0.5, depth) } },
        to: { part: null, offset: { y: hinge, z: scaled(0.5, depth) } },
      },
      color: painted.barrel,
      surface: "steel",
    },
    ...jaws.flatMap(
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
            ...look,
          }),
        ),
        ...(teeth.length > 1 ? [{
          id: `beam${side}`,
          shape: {
            type: "strut" as const,
            radius: tube,
            round: true as const,
            from: {
              part: `tooth${side}0`,
              station: { arc: 0, angle: beam },
            },
            to: {
              part: `tooth${side}${teeth.length - 1}`,
              station: { arc: 0, angle: beam },
            },
          },
          ...look,
        }] : []),
        {
          id: `wing${side}`,
          shape: {
            type: "plate",
            width: wingWidth,
            thickness,
            from: { part: null, offset: { x: scaled(sign, barrel), y: hinge } },
            to: {
              part: null,
              offset: { x: scaled(sign, quantity("wingSpread")), y: height },
            },
            across: { x: 0, y: 0, z: 1 },
            lies,
          },
          ...look,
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
      ...CLAW_CLIP_DRAW,
      seed,
      fixed: params,
      choices: { kind: { value: "clawClip", options: HAIR_CLIP_LIMITS } },
    },
    relations: [
      { type: "apart", things: ["wingLeft"], from: ["wingRight"] },
      {
        type: "apart",
        things: build.leftTeeth.map((_, i) => `toothLeft${i}`),
        from: build.rightTeeth.map((_, i) => `toothRight${i}`),
      },
    ],
    fits: [
      {
        parts: [
          "barrel",
          ...build.leftTeeth.map((_, i) => `toothLeft${i}`),
          ...build.rightTeeth.map((_, i) => `toothRight${i}`),
        ],
        depth: larger(scaled(0.5, thickness), scaled(scaled<never>(0.5, build.barrel), thickness)),
      },
      ...jaws.flatMap(({ side, teeth }) =>
        teeth.length > 1 ? [{
          parts: [`beam${side}`, ...teeth.map((_, i) => `tooth${side}${i}`)],
          depth: tube,
        }] : [],
      ),
    ],
    parts,
    connections: jaws.flatMap(({ side, teeth }) =>
      teeth.map(
        (share, i): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { z: scaled(share, depth) } },
          child: { part: `tooth${side}${i}` },
        }),
      ),
    ),
    joints: jaws.map(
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
        ...(joint === "jawAngle" ? { travel: quantity("jawAngle") } : {}),
        carries: [
          `wing${side}`,
          ...(teeth.length > 1 ? [`beam${side}`] : []),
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
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    rig: {
      couplings: [geared<Dimension>("jawAngleRight", "jawAngle")],
      symmetries: sidesAlike([
        ["jawAngle", "jawAngleRight"],
        ["leftGrip", "rightGrip"],
      ]),
    },
    physics: { mass: quantity("mass"), material: "plastic" },
  };
}
