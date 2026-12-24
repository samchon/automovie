import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { onBody } from "./onBody";
import { PUNCH_SECONDS } from "./PUNCH_SECONDS";
import { PUNCH_WAYS } from "./PUNCH_WAYS";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/**
 * How the right arm and the trunk of a person come to the moment `contact`, with the
 * hips between both footholds and the chest along +Z of the world.
 */
export function punchWith(body: string, front: IAutoMovieFrameReference, rear: IAutoMovieFrameReference): readonly IAutoMovieStagingStatement[] {
  const spread = { type: "bounded", least: -0.05, most: 0.05 } as const;
  return [
    {
      type: "goal", id: "hips", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("contact") },
      aim: {
        type: "frame", frame: onBody(body),
        in: { type: "between", members: [{ frame: front, weight: 1 }, { frame: rear, weight: 1 }] },
        hold: { x: spread, y: { type: "open" }, z: spread, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    },
    {
      type: "goal", id: "faces", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("contact") },
      aim: {
        type: "measure", within: { least: -8, most: 8 },
        measure: {
          type: "angle", a: TRIAL_WORLD, axisA: { x: 0, y: 0, z: 1 }, b: onBody(body, "chest"), axisB: { x: 0, y: 0, z: 1 },
          about: { x: 0, y: 1, z: 0 },
        },
      },
    },
    ...PUNCH_WAYS.map(({ of, axis, begins, turn, at, share }) => baseOf(
      `${of}-${axis}`, body, spanOf(atMoment("begin")),
      [{ at: atMoment("contact", -begins), values: [{ of, axis, value: turn }] }, { at: atMoment("contact"), values: [{ of, axis, value: at }] }],
      { pace: { type: "eased", passes: share }, ramp: PUNCH_SECONDS - begins },
    )),
  ];
}
