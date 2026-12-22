import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

type Dimension = AutoMovieArchetypeHairClip.Dimension;
type Affordance = AutoMovieArchetypeHairClip.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * Two bent jaws crossing no further than their shared hinge: each runs from its
 * wing above the hinge to its teeth below it, one on either side of the clip.
 */
export function createClawClip(
  params: AutoMovieArchetypeHairClip.IClawParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = wornSize("width");
  const height = wornSize("height");
  const depth = wornSize("depth");
  const thickness = wornSize("thickness");
  const tube = wornScale(0.5, thickness);
  const hinge = wornScale(0.5, height);
  const low = wornScale(0.25, height);
  const wing = wornScale(0.25, width);
  const tooth = wornScale(0.5, width);
  // The jaw at `+X` is the one the left fingers squeeze.
  const jaws = [
    { side: "Left", sign: 1, joint: "jawAngle", pinch: "pinchLeft" },
    { side: "Right", sign: -1, joint: "jawAngleRight", pinch: "pinchRight" },
  ] as const;
  const parts: Node<IAutoMovieModelElement>[] = jaws.flatMap(
    ({ side, sign }): Node<IAutoMovieModelElement>[] => [
      ...([-0.5, 0, 0.5] as const).map(
        (share, i): Node<IAutoMovieModelElement> => ({
          id: `tooth${side}${i}`,
          shape: {
            type: "path",
            radius: tube,
            round: true,
            points: [
              { x: wornScale(sign, wing), y: height, z: wornScale(share, depth) },
              { x: 0, y: hinge, z: wornScale(share, depth) },
              { x: wornScale(sign, tooth), y: low, z: wornScale(share, depth) },
              { x: wornScale(sign, thickness), y: tube, z: wornScale(share, depth) },
            ],
          },
          color: "#6b3f2a",
          surface: "plastic",
        }),
      ),
      {
        id: `spine${side}`,
        shape: {
          type: "strut",
          radius: tube,
          from: {
            part: null,
            offset: { x: wornScale(sign, wing), y: height, z: wornScale(-0.5, depth) },
          },
          to: {
            part: null,
            offset: { x: wornScale(sign, wing), y: height, z: wornScale(0.5, depth) },
          },
        },
        color: "#6b3f2a",
        surface: "plastic",
      },
    ],
  );
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = jaws.map(
    ({ side, sign, joint }): Node<IAutoMovieModelJoint<Affordance>> => ({
      id: joint,
      kind: "hinge",
      at: {
        part: null,
        offset: { y: hinge },
        facing: { out: { x: 0, y: 0, z: -sign }, along: { x: 1, y: 0, z: 0 } },
      },
      ...(joint === "jawAngle"
        ? { travel: wornSize("jawAngle") }
        : { follows: { type: "ratio", id: "jawAngle", ratio: 1 } }),
      carries: [`spine${side}`, `tooth${side}0`, `tooth${side}1`, `tooth${side}2`],
      rides: null,
    }),
  );
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    ...jaws.map(
      ({ sign, joint, pinch }): Node<IAutoMovieModelSite<Affordance>> => ({
        id: pinch,
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { x: wornScale(sign, wing), y: height },
          facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: joint,
        grip: "precision",
        aperture: thickness,
        length: depth,
      }),
    ),
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: hinge },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "clawClip",
    name: "claw clip",
    draw: {
      family: "hairClip",
      units: HAIR_CLIP_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "clawClip", options: HAIR_CLIP_LIMITS } },
      constraints: [
        {
          terms: { width: 1, thickness: -4 },
          minimum: 0,
          reason: "The teeth of the two jaws stand apart.",
        },
        {
          terms: { height: 0.25, thickness: -1 },
          minimum: 0,
          reason: "The teeth turn above the clip's foot.",
        },
      ],
    },
    parts,
    joints,
    sites,
    physics: { mass: wornSize("mass"), material: "plastic" },
  };
}
