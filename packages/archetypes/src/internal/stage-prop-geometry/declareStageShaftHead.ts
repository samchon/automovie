import type { AutoMovieArchetypeStageShaftProp } from "../../models/props/equipment/AutoMovieArchetypeStageShaftProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_SHAFT_HEADS } from "./STAGE_SHAFT_HEADS";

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
          radius: radius * height,
          round: true,
          from: { part: null, offset: { y: from * height } },
          to: { part: null, offset: { y: to * height } },
        },
      },
      ...(kind === "halberd"
        ? ([
            {
              id: "sideOrnament",
              color: "#bca6df",
              shape: {
                type: "strut",
                radius: 0.058 * height,
                round: true,
                from: { part: null, offset: { y: 0.83 * height } },
                to: {
                  part: null,
                  offset: { x: 0.15 * height, y: 0.8 * height },
                },
              },
            },
          ] as const)
        : []),
    ],
  };
}
