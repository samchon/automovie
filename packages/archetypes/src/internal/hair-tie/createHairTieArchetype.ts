import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { HAIR_TIE_REFERENCE } from "./HAIR_TIE_REFERENCE";
import { HAIR_TIE_UNITS } from "./HAIR_TIE_UNITS";

type Dimension = AutoMovieArchetypeHairTie.Dimension;
type Affordance = AutoMovieArchetypeHairTie.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * Two bends of eleven sides each of a regular ring of 24 sides. The two sides
 * left between them, in front and behind, are the strands that stretch.
 */
const BENDS = [
  {
    part: "bendLeft",
    joint: "stretch",
    grip: "stretchGripLeft",
    sign: 1,
    end: "min",
    arc: { from: -82.5, to: 82.5 },
  },
  {
    part: "bendRight",
    joint: "stretchRight",
    grip: "stretchGripRight",
    sign: -1,
    end: "max",
    arc: { from: 97.5, to: 262.5 },
  },
] as const;

/** The two strands that run from one bend to the other. */
const STRANDS = [
  { id: "strandFront", side: "max", inward: -1 },
  { id: "strandBack", side: "min", inward: 1 },
] as const;

/**
 * An elastic loop lying flat, drawn apart along X into a long loop.
 *
 * @todo Waits for a joint of the engine that states the force of a spring along
 *   its travel. Then `stretch` states the band's measured pull, which closes the
 *   loop and holds the hair.
 */
export function createHairTieArchetype(
  params: AutoMovieArchetypeHairTie.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const thickness = quantity("thickness");
  const tube = scaled(0.5, thickness);
  const radius = difference(scaled(0.5, quantity("diameter")), tube);
  const color = params.kind === "scrunchie" ? "#8b5a83" : "#1d1f22";
  const centre = (
    id: "wristWear" | "hairWear",
    out: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "socket",
    at: {
      part: null,
      offset: { y: tube },
      facing: { out: { x: 0, y: out, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hairTie",
    name: params.kind === "scrunchie" ? "scrunchie" : "elastic hair band",
    draw: withReference<Dimension>(
      {
        family: "hairTie",
        units: HAIR_TIE_UNITS,
        seed,
        fixed: params,
        laws: openLaws<Dimension>(params, {
          widest: scaled(2.5, quantity("diameter")),
        }),
        limits: {
          ...authoredLimits<Dimension>(HAIR_TIE_UNITS, {
            diameter: "A loop has a diameter.",
            thickness: "A band has a thickness.",
            stretch: "Each side of the loop draws out.",
            mass: "A tie has a weight.",
          }),
          ...statedLimits<Dimension>(params, HAIR_TIE_UNITS, {
            widest: "Elastic gives up to a width.",
          }),
        },
        constraints: [
          {
            terms: { diameter: 1, thickness: -3 },
            minimum: 0,
            reason: "A loop has an opening inside its band.",
          },
          {
            terms: { widest: 1, diameter: -1, stretch: -2 },
            minimum: 0,
            reason: "A loop draws out no wider than its elastic gives.",
          },
        ],
      },
      HAIR_TIE_REFERENCE[params.kind],
    ),
    parts: BENDS.map(
      ({ part, arc }): Node<IAutoMovieModelElement> => ({
        id: part,
        shape: {
          type: "torus",
          radius,
          tube,
          arc,
          segments: 11,
          radii: "face",
          round: true,
        },
        color,
        surface: "fabric",
      }),
    ),
    lines: STRANDS.map(({ id, side, inward }): Node<IAutoMovieModelLine> => {
      const end = ({ part, end: x, sign }: (typeof BENDS)[number]) => ({
        part,
        align: { x, y: "center" as const, z: side },
        offset: { x: scaled(sign, tube), z: scaled(inward, tube) },
      });
      const [left, right] = BENDS;
      return { id, from: end(left), to: end(right), radius: tube, color };
    }),
    connections: BENDS.map(({ part }) => ({
      parent: { part: null, offset: { y: tube } },
      child: { part },
    })),
    joints: BENDS.map(
      ({ part, joint, sign }): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: joint,
        kind: "slider",
        at: {
          part: null,
          offset: { x: scaled(sign, radius), y: tube },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: sign, y: 0, z: 0 } },
        },
        ...(joint === "stretch"
          ? { travel: quantity("stretch") }
          : { follows: { type: "ratio", id: "stretch", ratio: 1 } }),
        carries: [part],
        rides: null,
      }),
    ),
    sites: touching([
      centre("wristWear", 1),
      centre("hairWear", -1),
      ...BENDS.map(
        ({ grip, joint, sign }): Node<IAutoMovieModelSite<Affordance>> => ({
          id: grip,
          kind: "handle",
          symmetry: "round",
          at: {
            part: null,
            offset: { x: scaled(sign, radius), y: tube },
            facing: {
              out: { x: -sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          rides: joint,
          grip: "precision",
          aperture: thickness,
        }),
      ),
      {
        id: "mouthHold",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: tube, z: radius },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
    ]),
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}
