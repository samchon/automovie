import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { meetAt } from "../trial/meetAt";
import { offsetFrom } from "../trial/offsetFrom";
import { onBody } from "../trial/onBody";
import { spanOf } from "../trial/spanOf";
import { playSupport } from "./playSupport";

/** Bend both knees and stand up again without moving either sole. */
export function stageSquat(): playSupport.IProps {
  const { when } = playSupport;
  const open = { type: "open" } as const;
  const pitch = (time: number, value: number): IAutoMovieStagingStatement => ({
    type: "goal",
    id: `pitch${time}`,
    when: { type: "moment", at: when(time) },
    aim: {
      type: "frame", in: { type: "world" }, frame: onBody("pair"),
      hold: { x: open, y: open, z: open, turnX: { type: "held", value } },
    },
  });
  const key = (time: number, hip: number, knee: number, stop: boolean) => ({
    at: when(time),
    values: ["left", "right"].flatMap((side) =>
      ([["Thigh", -hip], ["Shank", knee], ["Foot", 0]] as const).map(([name, value]) =>
        ({ of: side + name, axis: "x" as const, value, ...(stop ? { rate: 0 } : {}) }))),
  });
  return {
    times: [3, 4],
    statements: [
      ...["left", "right"].map((side) =>
        meetAt(`${side}2`, spanOf(when(2), when(6)),
          offsetFrom(onBody("floor", "face"), { x: side === "left" ? 0.125 : -0.125, y: 0, z: 0 }),
          onBody("pair", `${side}Sole`))),
      pitch(2, 0), pitch(3, 12), pitch(4, 0),
      {
        type: "keys", id: "angles", body: "pair", pace: { type: "keyed" },
        keys: [key(2, 0, 0, true), key(3, 95, 105, false), key(4, 0, 0, true)],
      },
    ],
  };
}
