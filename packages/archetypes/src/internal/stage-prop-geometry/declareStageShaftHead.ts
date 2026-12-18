import type { AutoMovieArchetypeStageShaftProp } from "../../props/equipment/AutoMovieArchetypeStageShaftProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_SHAFT_HEADS } from "./STAGE_SHAFT_HEADS";
import { deriveStagePropShare } from "./deriveStagePropShare";

/** An upright rounded head, with a side ornament on a halberd. */
export function declareStageShaftHead(
  kind: AutoMovieArchetypeStageShaftProp.Kind,
  height: number,
): IStageWeaponHead {
  const { radius, from, to } = STAGE_SHAFT_HEADS[kind];
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#968ccc",
        shape: {
          type: "strut",
          radius: deriveStagePropShare(height, radius),
          round: true,
          from: { part: null, offset: { y: deriveStagePropShare(height, from) } },
          to: { part: null, offset: { y: deriveStagePropShare(height, to) } },
        },
      },
      ...(kind === "halberd"
        ? ([
            {
              id: "sideOrnament",
              color: "#bca6df",
              shape: {
                type: "strut",
                radius: deriveStagePropShare(height, 0.058),
                round: true,
                from: { part: null, offset: { y: deriveStagePropShare(height, 0.83) } },
                to: {
                  part: null,
                  offset: { x: deriveStagePropShare(height, 0.15), y: deriveStagePropShare(height, 0.8) },
                },
              },
            },
          ] as const)
        : []),
    ],
  };
}
