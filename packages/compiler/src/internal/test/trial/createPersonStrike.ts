import type { IAutoMovieFrameOffset, IAutoMovieStaging } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { createPersonRig } from "./createPersonRig";
import { goalOnPlace } from "./goalOnPlace";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { PUNCH_SECONDS } from "./PUNCH_SECONDS";
import { PUNCH_WAYS } from "./PUNCH_WAYS";
import { punchWith } from "./punchWith";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";

/**
 * A standing person drives the right fist to a place in the air, from two stated
 * footholds.
 *
 * It asks where a body stands whose foothold is not that of its base. No speed is
 * asked for: the base has one, and this declaration reads places alone.
 *
 * @param forward Metres by which the front foothold is moved toward the target.
 */
export function createPersonStrike(stature: number, mass: number, forward: number): IAutoMovieStaging {
  const h: number = stature;
  const foothold = (x: number, z: number): IAutoMovieFrameOffset => offsetFrom(onBody("ground", "floor"), { x, y: 0, z });
  const front: IAutoMovieFrameOffset = foothold(0.06 * h, 0.2 * h + forward);
  const rear: IAutoMovieFrameOffset = foothold(-0.06 * h, -0.15 * h);
  return {
    ...TRIAL_SETTING, id: "person-strike", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("person", createPersonRig(h, mass), {
        place: { position: { x: 0, y: 0.48 * h, z: 0.025 * h }, rotation: TRIAL_ORIGIN.rotation },
        values: [
          ...PUNCH_WAYS.map(({ of, axis, start }) => ({ of, axis, value: start })),
          { of: "leftShoulder", axis: "x", value: 40 }, { of: "leftElbow", axis: "bend", value: 120 },
        ],
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("contact", PUNCH_SECONDS), momentAt("end", PUNCH_SECONDS + 0.3),
      meetAt("frontStands", spanOf(atMoment("begin")), front, onBody("person", "leftToes")),
      meetAt("rearStands", spanOf(atMoment("begin")), rear, onBody("person", "rightToes")),
      goalOnPlace("meets", atMoment("contact"), onBody("person", "rightKnuckles"), { x: -0.129 * h, y: 0.7 * h, z: 0.32 * h }),
      ...punchWith("person", front, rear),
    ],
  };
}
