import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { COMPACT_MIRROR_UNITS } from "./COMPACT_MIRROR_UNITS";
import { declareClamshell } from "./declareClamshell";

/** A shut pocket compact with a mirrored lid. */
export function createClamshellCompact(
  params: AutoMovieArchetypeCompactMirror.ICompactParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, colors, ...fixed } = params;
  const shell = declareClamshell<Affordance>(
    { hinge: "lidHinge", grip: "baseGrip", face: "face", tab: "lidTab" },
    build,
    colors,
  );
  return {
    type: "model",
    location,
    id: id ?? "compactMirror",
    name: "pocket compact mirror",
    draw: {
      family: "compactMirror",
      units: COMPACT_MIRROR_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "clamshellCompact",
          options: {
            clamshellCompact: {
              limits: authoredLimits(COMPACT_MIRROR_UNITS, {
                diameter: "The round case is a positive diameter.",
                thickness: "The shut case has a positive thickness.",
                mass: "The compact has a positive mass.",
              }),
            },
            handMirror: {},
          },
        },
      },
      constraints: shell.constraints,
    },
    parts: shell.parts,
    connections: shell.connections,
    joints: shell.joints,
    fits: shell.fits,
    sites: touching(shell.sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeCompactMirror.Dimension;

type Affordance = AutoMovieArchetypeCompactMirror.Affordance;
