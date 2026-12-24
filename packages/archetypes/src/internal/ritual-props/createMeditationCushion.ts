import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { inscribedSquare } from "../authored-measures/inscribedSquare";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BUILDS } from "./RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "./RITUAL_PROPS_COLORS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";
import { sitting } from "../contact-surfaces/sitting";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Station = AutoMovieArchetypeRitualProps.IRing;

/** A round zafu: two panels piped to a side that bulges between them. */
export function createMeditationCushion(
  params: AutoMovieArchetypeRitualProps.IMeditationCushionParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, build: made, ...fixed } = params;
  const build = { ...RITUAL_PROPS_BUILDS.meditationCushion, ...made };
  const painted = { ...RITUAL_PROPS_COLORS, ...colors };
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
      stations: stations.map(({ at, radius }) => ({
        y: scaled(at, height),
        outer: scaled(0.5 * radius, diameter),
      })),
    },
    color,
  });
  const mirrored = (stations: readonly Station[]): readonly Station[] =>
    [...stations].reverse().map(({ at, radius }) => ({ at: 1 - at, radius }));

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
      laws: {
        faceDiameter: scaled(build.panel[0]!.radius, diameter),
        seatSide: inscribedSquare("faceDiameter"),
      },
      choices: {
        kind: { value: "meditationCushion", options: RITUAL_PROPS_OPTIONS },
      },
    },
    parts: [
      band("lowerPanel", build.panel, painted.cloth),
      band("lowerPiping", build.piping, painted.piping),
      band("side", build.side, painted.cloth),
      band("upperPiping", mirrored(build.piping), painted.piping),
      band("upperPanel", mirrored(build.panel), painted.cloth),
    ],
    sites: touching([
      sitting({
        id: "seat",
        at: {
          part: "upperPanel",
          align: { y: "max" },
          offset: { z: scaled(0.5, seat) },
        },
        width: seat,
        depth: seat,
      }),
    ]),
    stands: true,
    physics: { mass, material: "fabric" },
  };
}
