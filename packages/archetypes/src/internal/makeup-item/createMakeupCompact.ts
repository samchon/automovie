import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { CLAMSHELL_BUILD } from "../compact-mirror/CLAMSHELL_BUILD";
import { declareClamshell } from "../compact-mirror/declareClamshell";
import { touching } from "../contact-surfaces/touching";
import { MAKEUP_ITEM_UNITS } from "./MAKEUP_ITEM_UNITS";
import { makeupCoat } from "./makeupCoat";

/**
 * A shut powder compact with a mirrored lid and a pan. With a stated `powder` the pan is
 * covered with it, and the channel `worn` bares the pan again.
 */
export function createMakeupCompact(
  params: AutoMovieArchetypeMakeupItem.ICompactParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, powder, build, colors, ...fixed } = params;
  const shell = declareClamshell<Affordance>(
    {
      hinge: "lid",
      grip: "grip",
      face: "mirrorFace",
      tab: "lidTab",
      pan: "pan",
    },
    build,
    colors,
  );
  const coat =
    powder === undefined
      ? null
      : makeupCoat({
          channel: "worn",
          material: "powderCoat",
          color: powder,
          worn: true,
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
    parts: [
      ...shell.parts,
      ...(coat === null
        ? []
        : shell.parts
            .filter(({ id: part }) => part === "pan")
            .map(({ shape }) => ({
              id: "powderCoat",
              shape,
              material: "powderCoat",
              drawn: true as const,
            }))),
    ],
    connections: [
      ...shell.connections,
      ...(coat === null
        ? []
        : [{ parent: { part: "pan" }, child: { part: "powderCoat" } }]),
    ],
    ...(coat === null
      ? {}
      : {
          materials: coat.materials,
          outputs: coat.outputs,
          rig: { channels: coat.channels },
        }),
    joints: shell.joints,
    fits: [
      ...shell.fits,
      ...(coat === null
        ? []
        : [
            {
              parts: ["pan", "powderCoat"],
              depth: scaled(
                build?.pan ?? CLAMSHELL_BUILD.pan,
                quantity<Dimension>("thickness"),
              ),
            },
          ]),
    ],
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
