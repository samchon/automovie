import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartSupport,
} from "@automovie/interface";

import { SEATED_POSTURES } from "./SEATED_POSTURES";

/**
 * Declare the supports and the trunk of a body that sits down.
 *
 * The trunk inclines 35 degrees at its deepest onto a seat at knee height
 * (Janssen, Bussmann and Stam 2002, Phys Ther 82:866). A crossed left foot lands
 * 0.6 of the feet's spacing ahead of the right ankle and 0.4 across it
 * (provisional).
 */
export function declareSitting<Instant extends string>(
  props: Omit<IAutoMovieMotionHumanBase.ISitDown<Instant>, "phases">,
): IAutoMovieMotionHumanPartSupport<Instant> {
  const { times, seat }: typeof props = props;
  const crosses: boolean = props.legs === "crossed";
  const crossed: Instant | undefined = crosses ? times.crossed : undefined;
  const across: IAutoMovieMotionHumanBase.ISupportContact<Instant>[] =
    crossed === undefined
      ? []
      : [
          {
            effector: { type: "foot", side: "left" },
            target: {
              type: "proportional",
              of: { type: "link", link: "rightFoot" },
              axes: "heading",
              x: { shares: { hipHalfWidth: -0.8 } },
              z: { shares: { hipHalfWidth: 1.2 } },
            },
            start: crossed,
          },
        ];
  return {
    type: "support",
    props: {
      contacts: [
        {
          effector: { type: "foot", side: "left" },
          end: crosses ? times.seated : undefined,
        },
        { effector: { type: "foot", side: "right" } },
        {
          effector: { type: "pelvis" },
          target:
            "type" in seat
              ? (seat as IAutoMovieMotionFrameTarget)
              : { type: "seat", seat },
          start: times.contact,
        },
        ...across,
      ],
      keys: [
        ...(times.forward === undefined
          ? []
          : [
              {
                time: times.forward,
                posture: { pitch: 35, roll: 0, yaw: 0, lift: 0, joints: {} },
              },
            ]),
        { time: times.seated, posture: SEATED_POSTURES[props.back ?? "upright"] },
      ],
      ends: "seated",
    },
  };
}
