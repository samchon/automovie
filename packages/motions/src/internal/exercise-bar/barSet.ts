import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { performLayered } from "../layered-action/performLayered";
import { BAR_POSES } from "./BAR_POSES";
import type { IBarRepetition } from "./IBarRepetition";

/** A set of one bar exercise. */
export interface IBarSet {
  /** The two hand contacts, without their window. */
  hands: readonly Omit<
    IAutoMovieMotionHumanBase.ISupportContact<string>,
    "end" | "start"
  >[];

  /** The repetition. */
  rep: IBarRepetition;

  /** Whole repetitions. */
  count: number;

  /** The hands already hold the bars as the set is entered. */
  held: boolean;

  /** The hands keep the bars at the end. */
  stay: boolean;

  /** The posture with the hands on the bars and the feet down. */
  reach: IAutoMovieMotionHumanLieDown.IPose;

  /** The event at which the hands alone bear the body. */
  off: "hang" | "support";
}

/**
 * Mount the bars unless they are held, repeat the move, and drop to the floor
 * unless the body stays.
 *
 * Mounting and leaving take about a second each (provisional).
 */
export function barSet(
  context: IAutoMovieMotionHumanActionContext,
  { hands, rep, count, held, stay, reach, off }: IBarSet,
): ReturnType<typeof performLayered> {
  const reached: readonly IBarEvent[] = [
    ...(held
      ? []
      : [
          { name: "grip", seconds: 1, pose: reach },
          { name: off, seconds: 0.6, pose: rep.rest },
        ]),
    ...Array.from({ length: count }, (_, index): IBarEvent[] => [
      {
        name: `${rep.out}${index + 1}`,
        seconds: rep.going,
        pose: rep.reached,
      },
      {
        name: `${rep.back}${index + 1}`,
        seconds: rep.coming,
        pose: rep.rest,
      },
    ]).flat(),
    ...(stay
      ? []
      : [
          { name: "landed", seconds: 0.8, pose: reach },
          { name: "stood", seconds: 0.8, pose: BAR_POSES.stood },
        ]),
  ];
  return performLayered<string>(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: reached[0]!.seconds,
          event: false,
          fixed: true,
        },
        ...reached.map(
          ({ name }, index): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name,
            length: reached[index + 1]?.seconds ?? 0,
            fixed: true,
          }),
        ),
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...hands.map((hand) => ({
            ...hand,
            start: held ? undefined : "grip",
            end: stay ? undefined : "stood",
          })),
          ...(["left", "right"] as const).flatMap(
            (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
              ...(held ? [] : [{ effector: { type: "foot", side }, end: off } as const]),
              ...(stay
                ? []
                : [{ effector: { type: "foot", side }, start: "landed" } as const]),
            ],
          ),
        ],
        keys: reached.map(({ name, pose }) => ({
          time: name,
          posture: { ...pose, yaw: 0, lift: 0 },
          stop: true,
        })),
        balance: "free",
        ends: stay ? (off === "hang" ? "hanging" : undefined) : "standing",
      }),
    ],
    interrupts: {
      any: [
        {
          window: { start: reached.at(-1)!.name, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: [stay ? "grip" : "stanceFoot"],
        },
      ],
    },
  });
}

/** One posture of the set and the seconds of the move into it. */
interface IBarEvent {
  /** The event at which the posture is reached. */
  name: string;

  /** Seconds of the move. */
  seconds: number;

  /** The posture. */
  pose: IAutoMovieMotionHumanLieDown.IPose;
}
