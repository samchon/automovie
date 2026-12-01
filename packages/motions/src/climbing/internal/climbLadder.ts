import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesRanged,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HumanLadder } from "./HumanLadder";
import { admitLadderClimb } from "./admitLadderClimb";
import { planLadderAccess } from "./planLadderAccess";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Climbing a vertical fixed ladder from the floor before it in the four-beat
 * lateral pattern: right hand, right foot, left hand, left foot, one limb
 * moving at a time, so three limbs always hold the ladder (Jensen and Holland
 * 2020, Int J Environ Res Public Health 17:2897; three points of control,
 * OSHA 1926.1053(b)(22)).
 *
 * The ladder is a fixture prop whose rungs are its affordances `rung1`
 * upward (`HumanLadder`), spaced inside OSHA 1910.23(b)(2)'s 25 to 36 cm, and
 * the climber stands before it (`admitLadderClimb`). Both hands first reach
 * their rung, each in its shoulder's plane, while the feet stay on the floor
 * (`handsOn`). Then each
 * beat moves one limb up one rung: a hand grips the rung's middle line, a foot
 * stands with its ball on the rung's crown. The body is the hang base's: each
 * stance is the multi-contact posture nearest the one before, braced square to
 * the rigid ladder so the pelvis stays centred between the rails, and the new
 * hold bears before the old one lets go (`AutoMovieMotionHumanBase.hang`).
 *
 * A beat lasts a quarter of a rung at the climber's cadence, read at their
 * skill between the slowest and the fastest measured on short fixed ladders
 * (17 and 34.5 rungs a minute, Barron et al. 2017), and the performer's
 * manner varies it further by seed. Events: `handsOn`, then per
 * beat `<limb>Release<n>` as the limb leaves and `<limb>Contact<n>` as it
 * holds again.
 *
 * A named `landing` hands the whole floor-to-landing route, up or down, to
 * `planLadderAccess`, which stages it over the shared support law.
 */
export namespace climbLadder {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "climbLadder";

  /*
   * Cancel table: none; the climber holds the ladder at the end.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {};

  /*
   * The beat order of the four-beat lateral pattern.
   */
  export const ORDER: readonly IAutoMovieMotionHumanClimbLadder.Limb[] = [
    "rightHand",
    "rightFoot",
    "leftHand",
    "leftFoot",
  ];

  /*
   * A rung's radius when the ladder declares none (`HumanLadder.RUNG`).
   */
  export const RUNG: number = HumanLadder.RUNG;

  /*
   * Plan a ladder climb.
   * Parameter context: The action's context.
   * Returns: The plan, with the ladder it climbs.
   * Refuses when the ladder is no fixture, leans, spaces its rungs outside
   * the OSHA band or has too few above the hands, when the climber does not
   * stand before it facing it, or when the rung count is not a positive
   * integer.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbLadder.IParams>,
  ): IAutoMovieMotionHumanClimbLadder.IPlan {
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole("rungs", context.params.rungs ?? 3);
    const ladder: IAutoMovieMotionHumanLadder.ILadder = HumanLadder(
      context,
      context.params.ladder,
    );
    if (context.params.landing !== undefined)
      return {
        ...planLadderAccess(context, ladder, context.params.landing),
        ladder,
      };
    const at: ReturnType<typeof HumanLadder.prepareRung> =
      HumanLadder.prepareRung(ladder);
    const admitted: admitLadderClimb.IAdmitted = admitLadderClimb(
      context,
      ladder,
      count,
    );

    // The schedule: the hands' reach, then four beats a rung. Each phase is
    // named by the instant it opens, which is the arrival of the move before;
    // the last arrival is the end.
    const moves: IMove[] = [];
    for (let n: number = 1; n <= count; ++n)
      for (const limb of ORDER) moves.push({ limb, n });
    const arrivals: string[] = [
      "handsOn",
      ...moves.map((move: IMove): string => `${move.limb}Contact${move.n}`),
    ];
    // A beat is a quarter of a rung at the climber's cadence, read at their
    // skill between the slowest and the fastest measured.
    const beat: IAutoMovieMotionHumanPhasesRanged = {
      type: "range",
      range: {
        key: "ladder.beat",
        novice: 60 / (SLOWEST * ORDER.length),
        elite: 60 / (FASTEST * ORDER.length),
        unit: "s",
        axis: "timing",
        source: {
          type: "cited",
          citation:
            "Barron et al. 2017, the climb-assist study: 17 to 34.5 rungs a minute on short fixed ladders, four beats a rung",
        },
      },
    };
    const reach: number = Math.max(
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): number =>
          AutoMovieEngineVector3.distance(
            AutoMovieMotionHumanFrame.at(context, {
              target: { type: "link", link: `${side}Hand` },
              seconds: 0,
            }).position,
            at(admitted.hands, admitted.lane[side]),
          ),
      ),
    );
    const names: Record<string, string> = {
      end: arrivals.at(-1)!,
      ...Object.fromEntries(
        moves.map((move: IMove, j: number): [string, string] => [
          arrivals[j]!,
          `${move.limb}Release${move.n}`,
        ]),
      ),
    };
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "reach",
            length: { type: "aimed", reach, target: 2 * RUNG },
            event: false,
          },
          ...arrivals.slice(0, -1).map(
            (arrival: string): IAutoMovieMotionHumanPhases.IPhase<string> => ({
              name: arrival,
              length: beat,
            }),
          ),
        ],
        names,
        manner: context.params.manner,
      });

    // Each stance holds every limb where its moves have brought it: a hand on
    // its rung, a foot on the floor until its first move and on its rung after.
    type Level = Record<IAutoMovieMotionHumanClimbLadder.Limb, number>;
    const levels: Level[] = moves.reduce(
      (all: Level[], move: IMove): Level[] => [
        ...all,
        {
          ...all.at(-1)!,
          [move.limb]: move.limb.endsWith("Hand")
            ? admitted.hands + move.n
            : move.n,
        },
      ],
      [
        {
          rightHand: admitted.hands,
          leftHand: admitted.hands,
          rightFoot: 0,
          leftFoot: 0,
        },
      ],
    );
    function stance(
      arrival: string,
      level: Level,
    ): IAutoMovieMotionHumanBase.IHangStance<string> {
      return {
        at: arrival === arrivals.at(-1) ? "end" : arrival,
        holds: ORDER.map(
          (
            limb: IAutoMovieMotionHumanClimbLadder.Limb,
          ): IAutoMovieMotionHumanBase.IHold => {
            const side: AutoMovieHumanSide = limb.startsWith("left")
              ? "left"
              : "right";
            if (limb.endsWith("Hand"))
              return {
                effector: { type: "hand", side },
                target: onRung(level[limb], admitted.lane[side], "center"),
              };
            return {
              effector: { type: "foot", side },
              target:
                level[limb] === 0
                  ? { type: "surface", under: admitted.toes[side] }
                  : onRung(level[limb], admitted.feet[side], "crown"),
            };
          },
        ),
      };
    }
    function onRung(
      index: number,
      x: number,
      surface: "center" | "crown",
    ): IAutoMovieMotionHumanBase.IHoldTarget {
      return {
        type: "offset",
        of: { type: "site", entity: context.params.ladder, site: `rung${index}` },
        axes: "world",
        transform: {
          position: AutoMovieEngineVector3.subtract(
            at(index, x, surface),
            ladder.rungs![index - 1]!.center,
          ),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
    }
    const stances: IAutoMovieMotionHumanBase.IHangStance<string>[] = levels.map(
      (
        level: Level,
        j: number,
      ): IAutoMovieMotionHumanBase.IHangStance<string> =>
        stance(arrivals[j]!, level),
    );

    return {
      ...AutoMovieMotionHumanAuthoring.act(context, {
        phases,
        base: AutoMovieMotionHumanBase.hang(context, {
          phases,
          stances,
          braced: true,
        }),
        parts: [
          AutoMovieMotionHumanAuthoring.part({ defaults: admitted.defaults }),
        ],
      }),
      ladder,
    };
  }
}

/*
 * One beat's move: a limb up to its `n`-th new rung.
 */
interface IMove {
  limb: IAutoMovieMotionHumanClimbLadder.Limb;
  n: number;
}

/*
 * The slowest and the fastest climbing cadences measured on short fixed
 * ladders, rungs a minute (Barron et al. 2017, the climb-assist study).
 */
const SLOWEST: number = 17;
const FASTEST: number = 34.5;
