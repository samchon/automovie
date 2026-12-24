import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Station = readonly [up: number, out: number];

const CLOTH: string = "#6d2f4b";
const PIPING: string = "#4a1f33";

/** The flat face's radius as a share of the widest radius. */
const FACE: number = 0.74;

/** Heights and radii of the lower half's stations; the upper half mirrors it. */
const PANEL: readonly Station[] = [
  [0, FACE],
  [0.05, 0.87],
];
const PIPE: readonly Station[] = [
  [0.05, 0.89],
  [0.07, 0.89],
];
const SIDE: readonly Station[] = [
  [0.07, 0.88],
  [0.17, 0.96],
  [0.33, 1],
  [0.67, 1],
  [0.83, 0.96],
  [0.93, 0.88],
];

/** A round zafu: two panels piped to a side that bulges between them. */
export function createMeditationCushion(
  params: AutoMovieArchetypeRitualProps.IMeditationCushionParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  /** The largest square seat whose corners lie on the round face. */
  const seat = { dimension: "seatSide" } as const;
  const band = (
    name: string,
    stations: readonly Station[],
    color: string,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "tube",
      segments: 32,
      stations: stations.map(([up, out]) => ({
        y: scaled(up, height),
        outer: scaled(0.5 * out, diameter),
      })),
    },
    color,
  });
  const mirrored = (stations: readonly Station[]): readonly Station[] =>
    [...stations].reverse().map(([up, out]) => [1 - up, out]);

  return {
    type: "model",
    location,
    id: id ?? "meditationCushion",
    name: "meditation cushion",
    draw: {
      family: "ritualProps",
      units: RITUAL_PROPS_UNITS,
      seed,
      fixed,
      bands: RITUAL_PROPS_BANDS.meditationCushion,
      laws: {
        faceDiameter: scaled(FACE, diameter),
        seatSide: {
          type: "inscribed-side",
          diameter: "faceDiameter",
          ratio: 1,
        },
      },
      choices: {
        kind: { value: "meditationCushion", options: RITUAL_PROPS_OPTIONS },
      },
    },
    parts: [
      band("lowerPanel", PANEL, CLOTH),
      band("lowerPiping", PIPE, PIPING),
      band("side", SIDE, CLOTH),
      band("upperPiping", mirrored(PIPE), PIPING),
      band("upperPanel", mirrored(PANEL), CLOTH),
    ],
    sites: touching([
      {
        id: "seatSurface",
        kind: "seat",
        at: {
          part: "upperPanel",
          align: { y: "max" },
          offset: { z: scaled(0.5, seat) },
        },
        width: seat,
        depth: seat,
      },
    ]),
    stands: true,
    physics: { mass, material: "fabric" },
  };
}
