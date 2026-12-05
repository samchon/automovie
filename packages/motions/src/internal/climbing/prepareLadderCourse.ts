import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { admitLadderClimb } from "./admitLadderClimb";
import type { IPair as ILadderAccessRailsPair } from "./ladder-access-rails/IPair";
import { prepareRead as ladderAccessRailsPrepareRead } from "./ladder-access-rails/prepareRead";
import { prepareRung as humanLadderPrepareRung } from "./human-ladder/prepareRung";
import type { IAdmitted as IAdmitLadderClimbAdmitted } from "./admit-ladder-climb/IAdmitted";
import { RUNG as HUMAN_LADDER_RUNG } from "./human-ladder/RUNG";
import type { IRail as ILadderAccessRailsRail } from "./ladder-access-rails/IRail";

/** Bind the existing four-beat ladder schedule to the chosen grip material. */
export function prepareLadderCourse(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  ladder: IAutoMovieMotionHumanLadder.ILadder,
  count: number,
  grips: "rungs" | "rails",
  manner?: IAutoMovieMotionManner,
): ILadderCourse {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const { motion, point, poseAt, hasArticulations, mounted, worn, held } = prop.prop;
  if (
    motion !== undefined || point !== undefined || poseAt !== undefined ||
    hasArticulations === true || mounted !== undefined || worn !== undefined ||
    held !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ladder",
      value: subject,
      reason: "the ladder route requires stationary grip and foothold sites",
      fix: "stage the ladder as a stationary fixture",
    });
  const rails: ILadderAccessRailsPair | undefined = grips === "rungs"
    ? undefined
    : ladderAccessRailsPrepareRead(prop, prepareHumanFrame(ladder.frame))(
        context.offset,
      );
  if (grips === "rails" && rails === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "route.grips",
      value: grips,
      reason: "one or both upright side rails are missing",
      fix: "stage an upright side rail on either side of the rungs",
    });
  const at: ReturnType<typeof humanLadderPrepareRung> =
    humanLadderPrepareRung(ladder);
  const admitted: IAdmitLadderClimbAdmitted = admitLadderClimb(
    context,
    ladder,
    count,
  );

  const handGrips: Readonly<Record<AutoMovieHumanSide, readonly ILadderGrip[]>> = {
    left: handGripsFor("left"),
    right: handGripsFor("right"),
  };
  const feet: Readonly<Record<AutoMovieHumanSide, readonly IAutoMovieMotionHumanBase.IHoldTarget[]>> = {
    left: footholds("left"),
    right: footholds("right"),
  };

  // The schedule: the hands' reach, then four beats a rung. Each phase is
  // named by the instant it opens, which is the arrival of the move before;
  // the last arrival is the end.
  const moves: IMove[] = [];
  for (let n: number = 1; n <= count; ++n)
    for (const [i, part] of ORDER.entries()) moves.push({ part, n, i });
  const arrivals: string[] = [
    "handsOn",
    ...moves.map(
      (move: IMove): string => `${move.part.limb}Contact${move.n}`,
    ),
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
    ...(["left", "right"] as const).map((side: AutoMovieHumanSide): number =>
      AutoMovieEngineVector3.distance(
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "link", link: `${side}Hand` },
        })(0).position,
        grip(side, admitted.hands).point,
      ),
    ),
  );
  const names: Record<string, string> = {
    end: arrivals.at(-1)!,
    ...Object.fromEntries(
      moves.map((move: IMove, j: number): [string, string] => [
        arrivals[j]!,
        `${move.part.limb}Release${move.n}`,
      ]),
    ),
  };
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "reach",
          length: { type: "aimed", reach, target: 2 * HUMAN_LADDER_RUNG },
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
      manner: manner,
    });

  // Each stance holds every limb where its moves have brought it: a hand on
  // its rung, a foot on the floor until its first move and on its rung after.
  // A level is the rung of each limb, in the order of `ORDER`.
  const levels: number[][] = [
    ORDER.map((part: IPart): number => part.hand ? admitted.hands : 0),
  ];
  for (const move of moves)
    levels.push(
      levels
        .at(-1)!
        .map((rung: number, i: number): number =>
          i !== move.i
            ? rung
            : move.part.hand
              ? admitted.hands + move.n
              : move.n,
        ),
    );
  function stance(
    arrival: string,
    level: readonly number[],
  ): IAutoMovieMotionHumanBase.IHangStance<string> {
    return {
      time: arrival === arrivals.at(-1) ? "end" : arrival,
      holds: ORDER.map(
        (
          part: IPart,
          i: number,
        ): IAutoMovieMotionHumanBase.IHold => {
          const { side, hand }: IPart = part;
          if (hand)
            return {
              effector: { type: "hand", side },
              target: grip(side, level[i]!).target,
            };
          return {
            effector: { type: "foot", side },
            target: feet[side][level[i]!]!,
          };
        },
      ),
    };
  }
  function onRung(
    index: number,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanBase.IHoldTarget {
    return {
      type: "offset",
      of: {
        type: "site",
        entity: subject,
        site: `rung${index}`,
      },
      axes: "world",
      transform: {
        position: AutoMovieEngineVector3.subtract(
          point,
          ladder.rungs![index - 1]!.center,
        ),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
  const stances: IAutoMovieMotionHumanBase.IHangStance<string>[] = levels.map(
    (
      level: number[],
      j: number,
    ): IAutoMovieMotionHumanBase.IHangStance<string> =>
      stance(arrivals[j]!, level),
  );
  return { phases, stances, defaults: admitted.defaults };

  function grip(side: AutoMovieHumanSide, index: number): ILadderGrip {
    return handGrips[side][index - admitted.hands]!;
  }

  function handGripsFor(side: AutoMovieHumanSide): ILadderGrip[] {
    const rail: ILadderAccessRailsRail | undefined = rails?.[side];
    return Array.from({ length: count + 1 }, (_, step): ILadderGrip => {
      const index: number = admitted.hands + step;
      if (rail === undefined) {
        const point: IAutoMovieVector3 = at(index, admitted.lane[side]);
        return { point, target: onRung(index, point) };
      }
      const height: number = ladder.rungs![index - 1]!.center.y;
      const along: number = (height - rail.center.y) / rail.axis.y;
      AutoMovieMotionHumanRefusal.Bound.within(
        rail.id,
        along,
        -rail.half,
        rail.half,
        "m",
      );
      const position: IAutoMovieVector3 =
        AutoMovieEngineVector3.scale(rail.axis, along);
      return {
        point: AutoMovieEngineVector3.add(rail.center, position),
        target: {
          type: "offset",
          of: { type: "site", entity: subject, site: rail.id },
          axes: "world",
          transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      };
    });
  }

  function footholds(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHoldTarget[] {
    return [
      { type: "surface", under: admitted.toes[side] },
      ...Array.from({ length: count }, (_, i): IAutoMovieMotionHumanBase.IHoldTarget =>
        onRung(i + 1, at(i + 1, admitted.feet[side], "crown")),
      ),
    ];
  }
}

interface ILadderCourse {
  phases: IAutoMovieMotionHumanPhases<string>;
  stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[];
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
}

interface ILadderGrip {
  point: IAutoMovieVector3;
  target: IAutoMovieMotionHumanBase.IHoldTarget;
}

/**
 * The beat order of the four-beat lateral pattern.
 */
const ORDER: readonly IPart[] = [
  { limb: "rightHand", side: "right", hand: true },
  { limb: "rightFoot", side: "right", hand: false },
  { limb: "leftHand", side: "left", hand: true },
  { limb: "leftFoot", side: "left", hand: false },
];

/**
 * A limb, its side, and whether it is a hand.
 */
interface IPart {
  limb: IAutoMovieMotionHumanClimbLadder.Limb;
  side: AutoMovieHumanSide;
  hand: boolean;
}

/**
 * One beat's move: a limb up to its `n`-th new rung.
 */
interface IMove {
  part: IPart;
  n: number;

  /**
   * The limb's place in `ORDER`.
   */
  i: number;
}

/**
 * The slowest and the fastest climbing cadences measured on short fixed
 * ladders, rungs a minute (Barron et al. 2017, the climb-assist study).
 */
const SLOWEST: number = 17;
const FASTEST: number = 34.5;
