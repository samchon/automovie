import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { FINGER_RING_BANDS } from "./FINGER_RING_BANDS";
import { FINGER_RING_COLORS } from "./FINGER_RING_COLORS";
import { FINGER_RING_PIECES } from "./FINGER_RING_PIECES";
import { FINGER_RING_UNITS } from "./FINGER_RING_UNITS";

type Dimension = AutoMovieArchetypeFingerRing.Dimension;
type Affordance = AutoMovieArchetypeFingerRing.Affordance;

const FINGER: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * The three pinches of the band. The side ones run round the band, so that the
 * pads close on the wire along the finger and can turn a worn ring.
 */
const PINCHES = [
  { id: "leftGrip", x: 1, y: 0, along: { x: 0, y: 1, z: 0 } },
  { id: "rightGrip", x: -1, y: 0, along: { x: 0, y: 1, z: 0 } },
  { id: "grip", x: 0, y: 1, along: FINGER },
] as const;

/** A plain ring of round wire in the XY plane, the finger along Z. */
export function createFingerRingArchetype(
  { location, id: named, colors, ...fixed }: AutoMovieArchetypeFingerRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const wire = quantity("wire");
  const tube = scaled(0.5, wire);
  const radius = sum(
    { operator: "/", left: quantity("circumference"), right: 2 * Math.PI },
    tube,
  );
  return {
    type: "model",
    location,
    id: named ?? "fingerRing",
    name: "finger ring",
    draw: {
      family: "fingerRing",
      units: FINGER_RING_UNITS,
      seed,
      fixed,
      bands: FINGER_RING_BANDS,
      limits: authoredLimits<Dimension>(FINGER_RING_UNITS, {
        wire: "A wire has a diameter.",
        mass: "A ring has a weight.",
      }),
    },
    parts: [
      {
        id: "band",
        shape: {
          type: "torus",
          radius,
          tube,
          radii: "face",
          round: true,
          segments: FINGER_RING_PIECES,
        },
        color: colors?.band ?? FINGER_RING_COLORS.band,
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null, turn: { x: 90 } }, child: { part: "band" } },
    ],
    joints: [
      {
        id: "spin",
        kind: "hinge",
        at: {
          part: null,
          facing: { out: FINGER, along: { x: 1, y: 0, z: 0 } },
        },
        travel: 360,
        reverse: 360,
        carries: ["band"],
        rides: null,
      },
    ],
    sites: touching([
      ...PINCHES.map(
        ({
          id,
          x,
          y,
          along,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id,
          symmetry: "none",
          at: {
            part: null,
            offset: { x: scaled(x, radius), y: scaled(y, radius) },
            facing: { out: { x, y, z: 0 }, along },
          },
          aperture: wire,
        }),
      ),
      {
        id: "wear",
        at: { part: null, facing: { out: FINGER } },
        depth: wire,
      },
    ]),
    // The band turns about the finger, which lies in the mirror.
    rig: {
      symmetries: sidesAlike([["leftGrip", "rightGrip"]], "x", [{ of: "spin" }]),
    },
    physics: {
      mass: quantity("mass"),
      material: "steel",
      acoustic: "metal",
    },
  };
}
