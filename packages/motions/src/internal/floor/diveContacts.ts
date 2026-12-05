import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IPrepared as IDiveContactsPrepared } from "./dive-contacts/IPrepared";

/**
 * The dive's contact windows: both feet planted through the take-off (on the
 * held ball for a dive), the seat lying from the landing (or from three tenths
 * into a slide's travel), a slide's feet bearing as they slide, and a dive's
 * landing hand planted from the landing.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `contacts`.
 */
export function diveContacts(
  prepared: IDiveContactsPrepared,
): IAutoMovieMotionHumanContactWindow[] {
  const { ratio, crouch, kind, travel, toLeft }: IDiveContactsPrepared =
    prepared;
  return [
    ...(["leftFoot", "rightFoot"] as const).map(
      (part: PlanContactsPart): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "plant",
        start: 0,
        end: ratio(crouch),
        support: { kind: "ground" },
        // A dive's foot rolls about its held ball at the toe-off.
        ...(kind === "dive" ? { socket: "ball" as const } : {}),
      }),
    ),
    {
      part: "seat",
      kind: "lie",
      start: ratio(kind === "dive" ? crouch + travel : crouch + 0.3 * travel),
      end: 1,
      support: { kind: "ground" },
    },
    // A slide's feet stay on the floor and slide with it, bearing.
    ...(kind === "slide"
      ? (["leftFoot", "rightFoot"] as const).map(
          (part: PlanContactsPart2): IAutoMovieMotionHumanContactWindow => ({
            part,
            kind: "bear",
            start: ratio(crouch),
            end: 1,
            support: { kind: "ground" },
          }),
        )
      : []),
    ...(kind === "dive"
      ? [
          {
            part: toLeft > 0 ? ("leftHand" as const) : ("rightHand" as const),
            kind: "plant" as const,
            start: ratio(crouch + travel),
            end: 1,
            support: { kind: "ground" as const },
          },
        ]
      : []),
  ];
}

/**
 * The alternatives of `PlanContactsPart`'s site.
 */
type PlanContactsPart = "leftFoot" | "rightFoot";

/**
 * The alternatives of `PlanContactsPart2`'s site.
 */
type PlanContactsPart2 = "leftFoot" | "rightFoot";
