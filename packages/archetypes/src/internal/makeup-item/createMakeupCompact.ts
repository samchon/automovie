import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { declareClamshell } from "../compact-mirror/declareClamshell";
import { touching } from "../contact-surfaces/touching";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";

/**
 * A shut powder compact with a mirrored lid and a pan.
 *
 * @todo Waits for a stuff of the engine that passes from one thing to another.
 *   Then the pan holds powder that a brush takes up.
 */
export function createMakeupCompact(
  params: AutoMovieArchetypeMakeupItem.ICompactParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const shell = declareClamshell<Affordance>({
    hinge: "lid",
    grip: "grip",
    face: "mirrorFace",
    tab: "lidTab",
    pan: "pan",
  });
  return {
    type: "model",
    location,
    id: id ?? "makeupItem",
    name: "powder compact",
    draw: {
      family: "makeupItem",
      units: MAKEUP_ITEM_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "compactMirror",
          options: {
            compactMirror: {
              limits: authoredLimits(MAKEUP_ITEM_UNITS, {
                diameter: "The round case is a positive diameter.",
                thickness: "The shut case has a positive thickness.",
                mass: "The compact has a positive mass.",
              }),
            },
            makeupBrush: {},
            mascaraTube: {},
            mascaraWand: {},
          },
        },
      },
      constraints: shell.constraints,
    },
    parts: shell.parts,
    connections: shell.connections,
    joints: shell.joints,
    sites: touching(shell.sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

type Affordance = AutoMovieArchetypeMakeupItem.Affordance;
