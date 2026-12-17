import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";

import { seatTarget } from "./seatTarget";

/**
 * Declare the supports of a body that enters a car with one leg first.
 *
 * The other leg bears until the seat does, then follows onto its rest. The hand
 * on the leading side takes the hold the seat declares for it. The seated key
 * has level thighs and upright shanks (ISO 7250-1).
 */
export function declareCarEntry(
  seat: IAutoMovieMotionHumanSeated.ISeat,
  lead: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartSupport<"leadIn" | "seated" | "swung"> {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const hold: ReturnType<typeof seatTarget> = seatTarget(
    seat,
    seat.handholdPoints?.[lead],
    seat.handholds?.[lead],
  );
  return {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "foot", side: lead }, end: "leadIn" },
        {
          effector: { type: "foot", side: trail, point: "ball" },
          kind: "pivot",
          end: "seated",
        },
        {
          effector: { type: "pelvis" },
          target: { type: "seat", seat },
          start: "seated",
        },
        ...(["left", "right"] as const).flatMap(
          (side): IAutoMovieMotionHumanPartSupport<"seated" | "swung">["props"]["contacts"] => {
            const rest: ReturnType<typeof seatTarget> = seatTarget(
              seat,
              seat.footrestPoints?.[side],
              seat.footrests?.[side] && {
                position: seat.footrests[side],
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            );
            return rest === undefined
              ? []
              : [
                  {
                    effector: { type: "foot", side, point: "ball" },
                    target: rest,
                    start: side === lead ? "seated" : "swung",
                  },
                ];
          },
        ),
        ...(hold === undefined
          ? []
          : [
              {
                effector: { type: "hand", side: lead } as const,
                target: hold,
                kind: "grip" as const,
                start: "seated" as const,
              },
            ]),
      ],
      keys: [
        {
          time: "seated",
          posture: {
            pitch: 0,
            roll: 0,
            yaw: 0,
            lift: 0,
            joints: {
              leftUpperLeg: [90, 0, 0],
              rightUpperLeg: [90, 0, 0],
              leftLowerLeg: [90, 0, 0],
              rightLowerLeg: [90, 0, 0],
            },
          },
        },
      ],
      ends: "seated",
    },
  };
}
