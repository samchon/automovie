import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { inscribedSquare } from "../authored-measures/inscribedSquare";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BUILDS } from "./RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "./RITUAL_PROPS_COLORS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

/**
 * A round zafu: one filled body of two panels and the side that bulges between them,
 * and the piping drawn round each panel.
 */
export function createMeditationCushion(
  params: AutoMovieArchetypeRitualProps.IMeditationCushionParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, build: made, squeeze, ...fixed } = params;
  const build = { ...RITUAL_PROPS_BUILDS.meditationCushion, ...made };
  const painted = { ...RITUAL_PROPS_COLORS, ...colors };
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  /** The largest square seat whose corners lie on the round face. */
  const seat = { dimension: "seatSide" } as const;
  const edge: number = build.panel.at(-1)!.radius;
  /** The cord sewn round the edge of a panel. */
  const piping = (
    name: string,
    stations: readonly Station[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "tube",
      stations: stations.map(({ at, radius }) => ({
        y: scaled(at, height),
        outer: scaled(scaled<never>(0.5, radius), diameter),
        inner: scaled(scaled<never>(0.5, edge), diameter),
      })),
    },
    color: painted.piping,
    drawn: true,
  });
  const mirrored = (stations: readonly Station[]): readonly Station[] =>
    [...stations].reverse().map(({ at, radius }) => ({ at: difference<never>(1, at), radius }));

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
      {
        id: "body",
        shape: {
          type: "tube",
          stations: [
            ...build.panel,
            ...build.side,
            ...mirrored(build.panel),
          ].map(({ at, radius }) => ({
            y: scaled(at, height),
            outer: scaled(scaled<never>(0.5, radius), diameter),
          })),
        },
        color: painted.cloth,
        ...(squeeze === undefined ? {} : { yields: squeeze }),
      },
      piping("lowerPiping", build.piping),
      piping("upperPiping", mirrored(build.piping)),
    ],
    sites: touching([
      sitting({
        id: "seat",
        at: {
          part: "body",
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
type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;

type Station = IAutoMovieModelDeclaration.IBind<AutoMovieArchetypeRitualProps.IRing, never>;
