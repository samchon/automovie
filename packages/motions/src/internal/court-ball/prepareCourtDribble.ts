import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The dribbling palm's attitude along the root frame: its outward normal (`+Y`)
 * turned down and the fingers (`+Z`) kept ahead, a half turn about `+Z`.
 */
const DOWN = { x: 0, y: 0, z: 1, w: 0 } as const;

/**
 * The dribble's cuts: once the last rebound is held, into standing, a walk, a
 * run, a pass or another dribble.
 */
const DRIBBLE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: (["stand", "walk", "run", "ballSport", "chestPass", "dribble"] as const).map(
      (target) => ({
        target,
        window: { start: "held", end: 1 },
        blend: "smooth" as const,
      }),
    ),
  });

/**
 * Prepare a basketball dribble: the held ball pushed from the palm's place
 * `count` times, each rebound taken back there and pushed again, standing or
 * over a ground-level carrier.
 *
 * @param context The occurrence, with the ball, hand, count, cadence, contact,
 *   palm place and stroke bound.
 * @returns The prepared dribble with `release1` decisive.
 * @throws {AutoMovieMotionHumanRefusal} `base` on `over` for a carrier on a
 *   prop; `base` on `base` for a standing dribble not entered standing;
 *   `affordance` on `ball` when the hand does not hold it; `parameter` on
 *   `hand` when the other hand holds it too, on `count`, `period`, `contact`
 *   and `stroke` out of their ranges; the reach's and the launch's refusals.
 */
export function prepareCourtDribble(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanBallSport.IDribble = context.params;
  if (context.carrier?.support !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the ball bounces on the ground, and the carrier stands on a prop",
      fix: "dribble standing or over a walk or run on the ground",
    });
  if (context.carrier === undefined)
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
  const hand: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
    prop: params.ball,
    side: AutoMovieMotionHumanDominance.hand(context, params.hand),
    axis: "ball",
  });
  const holding: readonly AutoMovieHumanSide[] = AutoMovieMotionHumanEntry.holding(
    context,
    params.ball,
  );
  if (holding.length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hand",
      value: holding,
      reason: "a dribble pushes the ball from one hand, and both hands hold it",
      fix: "enter with the ball in the dribbling hand alone",
    });
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole("count", params.count);
  const period: number = AutoMovieMotionHumanRefusal.Bound.above(
    "period",
    params.period,
    0,
    "s",
  );
  const contact: number = AutoMovieMotionHumanRefusal.Bound.within(
    "contact",
    params.contact,
    0,
    period,
    "s",
    "both",
  );
  const stroke: number = AutoMovieMotionHumanRefusal.Bound.least(
    "stroke",
    params.stroke,
    0,
    "m",
  );
  const bounce: number = period - contact;
  // The palm's place from the pelvis along the root frame: the rig origin's
  // frame, its origin moved to where the pelvis stands over it at rest.
  const place: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    context.body.rest[AutoMovieEngineBoneIndex.hips]!,
    params.palm,
  );

  // The hand gathers the ball to the palm's place over one bounce's time,
  // then pushes, lets go, and takes each rebound back as the next push.
  const pushes: readonly number[] = Array.from({ length: count }, (_, i) => i + 1);
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "gather", length: bounce, fixed: true, event: false },
        ...pushes.flatMap((i: number) => [
          { name: `push${i}`, length: contact, fixed: true },
          { name: `release${i}`, length: bounce, fixed: true },
        ]),
        { name: "held", length: contact, fixed: true },
      ],
    },
  );
  const palm = (lowered: number): IAutoMovieMotionHumanEffectorGoal => ({
    effector: { type: "hand", side: hand, surface: "palm" },
    target: {
      type: "offset",
      of: { type: "root" },
      transform: {
        position: { ...place, y: place.y - lowered },
        rotation: DOWN,
      },
    },
    align: "frame",
    track: "live",
  });
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, {
    phases,
  });
  const under: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [
    base,
  ]);
  const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(under, {
    phases,
    side: hand,
    stages: [
      ...pushes.flatMap((i: number): IAutoMovieMotionHumanReach.IStage<string>[] => [
        { type: "goal", goal: palm(0), start: `push${i}` },
        { type: "goal", goal: palm(stroke), start: `release${i}` },
      ]),
      { type: "goal", goal: palm(0), start: "held" },
    ],
    shape: "flat",
    recourse: [],
  });
  const acted: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(under, [
    arm,
  ]);
  const launches: IAutoMovieMotionHumanPreparedPart[] = pushes.map(
    (i: number): IAutoMovieMotionHumanPreparedPart =>
      AutoMovieMotionHumanCustody.launch(acted, {
        phases,
        prop: params.ball,
        sides: [hand],
        ...(i === 1 ? {} : { start: `push${i}` }),
        time: `release${i}`,
        aim: { type: "rebound", time: i === count ? "held" : `push${i + 1}` },
      }),
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [arm, ...launches],
    decisive: "release1",
    family: "dribble",
    interrupts: DRIBBLE_INTERRUPTS,
    ...(context.carrier === undefined ? {} : { overlay: true }),
  });
}
