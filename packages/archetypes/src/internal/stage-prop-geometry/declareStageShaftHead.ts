import type { AutoMovieArchetypeStageShaftProp } from "../../models/props/equipment/AutoMovieArchetypeStageShaftProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_SHAFT_HEADS } from "./STAGE_SHAFT_HEADS";

/** An upright rounded head, with a side ornament on a halberd. */
export function declareStageShaftHead(
  kind: AutoMovieArchetypeStageShaftProp.Kind,
): IStageWeaponHead {
  const height = { dimension: "height" } as const;
  const scaled = (factor: number) =>
    ({ operator: "*", left: factor, right: height }) as const;
  const { radius, from, to } = STAGE_SHAFT_HEADS[kind];
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#968ccc",
        shape: {
          type: "strut",
          radius: scaled(radius),
          round: true,
          from: { part: null, offset: { y: scaled(from) } },
          to: { part: null, offset: { y: scaled(to) } },
        },
      },
      ...(kind === "halberd"
        ? ([
            {
              id: "sideOrnament",
              color: "#bca6df",
              shape: {
                type: "strut",
                radius: scaled(0.058),
                round: true,
                from: { part: null, offset: { y: scaled(0.83) } },
                to: {
                  part: null,
                  offset: { x: scaled(0.15), y: scaled(0.8) },
                },
              },
            },
          ] as const)
        : []),
    ],
  };
}
