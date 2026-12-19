import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDrawFromCarrier,
} from "@automovie/interface";

import { actWithHolder } from "../prop-custody/actWithHolder";
import { CARRIER_DRAW } from "./CARRIER_DRAW";

/** Carry a held object from its carrier's seat to the opening. */
export function prepareHumanCarrierDraw(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanDrawFromCarrier, "pull">>,
): ReturnType<typeof CARRIER_DRAW> {
  const { prop, hand, from }: typeof context.params = context.params;
  const opening: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: from.prop,
    site: from.aperture,
  };
  return CARRIER_DRAW(context, {
    timing: {
      phases: [
        {
          name: "draw",
          length: {
            type: "aimed",
            reach: {
              type: "frames",
              from: { type: "site", entity: from.prop, site: from.point },
              to: opening,
            },
            target: 0,
          },
          event: false,
        },
      ],
      names: { end: "drawn" },
    },
    groups: [[
      actWithHolder(prop, hand, (lead: AutoMovieHumanSide) => ({
        type: "custodyMove",
        props: {
          prop,
          lead,
          frame: opening,
          path: [
            {
              time: "end",
              pose: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      })),
    ]],
  });
}
