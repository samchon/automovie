import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A stationary-base pour: the held source is brought with its lip above a
 * fixed recipient's mouth, tipped about the lip, held while it flows, righted
 * and carried back, the grip kept throughout (`AutoMovieMotionHumanReach.arm`
 * with the held lip as the effector, `AutoMovieMotionHumanCustody.carry`).
 * EPIC-KITCHENS-100 provides observational action context (Damen et al.,
 * 2021, https://arxiv.org/abs/2006.13256). The stage lengths, the tilt and the
 * gap are the author's; the stages share the performance's tempo scale.
 *
 * Events: `approachStart`, `tipStart`, `flowStart` (the decisive instant),
 * `flowEnd` and `retreatStart`; `flowStart` and `flowEnd` bound the transfer
 * that `pour.liquid` accounts for.
 */
export const pour: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPour.IParams> & {
  /**
   * Reads the liquid balance in millilitres from this pour's flow events.
   * `seconds` is relative to the start of the matched `plan`. Transfer is
   * uniform from `flowStart` to `flowEnd`. The recipient takes only the volume
   * it has room for, and the rest is reported as spill. A `parameter` refusal
   * on `transferMl` asks for feasible authored volumes. A refusal on `time`
   * asks for the pour's plan with ordered flow events.
   */
  liquid: typeof liquid;
} = {
  ...AutoMovieMotionHumanAuthoring.law({
    name: "pour",
    interrupts: {},
    plan: act,
  }),
  liquid,
};

/*
 * The cone the held vessel's axis keeps about the asked attitude, degrees: the
 * 10 degrees the staged pour admitted at its sampled poses, provisional.
 */
const TIP_CONE: number = 10;

/*
 * The cosine of the 5 degrees of staged placement error an upright vessel or
 * opening is admitted with.
 */
const UPRIGHT: number = Math.cos((5 * Math.PI) / 180);

/*
 * World vertical, for the stationary vessel and the gravity cue.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A pour's act: the arm carries the held lip onto a point the gap above the
 * recipient's mouth with the vessel upright by `tipStart`, tips it by the tilt
 * about the lip by `flowStart`, holds it there until `flowEnd`, rights it by
 * `retreatStart` and returns to rest by the end, over the entered base, the
 * grip kept.
 * Parameter context: Entry with both feet planted and the named source in hand.
 * Returns: The act.
 * When a stage, the tilt, the gap or a volume is out of range, the entry does
 * not stand on both feet, or either vessel lacks the rim, mouth or upright
 * axis a pour needs.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanPour.IParams = context.params;
  admit(p, context.tempo ?? 1);
  standing(context);
  const side: AutoMovieHumanSide = p.hand ?? "right";
  movable(context.prop(p.source).prop);
  const receiving: IRecipient = recipient(context, p.source, p.target);

  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approachStart", length: p.timing.approach },
        { name: "tipStart", length: p.timing.tip },
        { name: "flowStart", length: p.timing.flow },
        { name: "flowEnd", length: p.timing.right },
        { name: "retreatStart", length: p.timing.retreat },
      ],
    });
  if (phases.duration > 10)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "timing",
      value: phases.duration,
      feasible: { kind: "range", minimum: null, maximum: 10, unit: "s" },
      reason: `the pour lasts ${phases.duration.toFixed(2)} s at this tempo, more than 10 s`,
      fix: "shorten the stages",
    });

  // The vessel tips toward its lip: its axis turns by the tilt from vertical
  // toward the lip's horizontal side, as the hand holds it at the entry.
  const lip: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "site", entity: p.source, site: "lip" },
    seconds: 0,
  });
  const body: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "root", entity: p.source },
    seconds: 0,
  });
  const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    lip.position,
    body.position,
  );
  const radial: IAutoMovieVector3 = { x: outward.x, y: 0, z: outward.z };
  if (
    AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(lip.rotation, UP),
      UP,
    ) < UPRIGHT ||
    AutoMovieEngineVector3.length(radial) < 0.005
  )
    throw vessel(
      "source",
      p.source,
      "the held vessel needs an upright axis and a lip off its axis",
    );
  const radians: number = (p.tilt * Math.PI) / 180;
  const tipped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(UP, Math.cos(radians)),
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(radial),
      Math.sin(radians),
    ),
  );
  const aboveMouth: IAutoMovieMotionFrameTarget.IOffset = {
    type: "offset",
    of: { type: "site", entity: p.target, site: "mouth" },
    transform: {
      position: { x: 0, y: p.gap, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    axes: "world",
  };
  // The recipient's root and sites may be placed by the performance. Bind
  // the admitted mouth only when that placement is certified for every stage.
  const above: IAutoMovieMotionFrameTarget =
    receiving.reader.restsThrough?.(context.start + phases.duration) === true
      ? {
          type: "world",
          transform: AutoMovieMotionHumanFrame.at(context, {
            target: {
              ...aboveMouth,
              of: { type: "world", transform: receiving.opening },
            },
            seconds: 0,
          }),
        }
      : aboveMouth;
  const held = (
    attitude: IAutoMovieVector3,
  ): IAutoMovieMotionHumanEffectorGoal => ({
    effector: { type: "held", prop: p.source, site: "lip" },
    target: above,
    align: "frame",
    tolerance: {
      rotation: { type: "cone", axis: UP, target: attitude, degrees: TIP_CONE },
    },
  });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "flowStart",
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        from: "start",
        stages: [
          { type: "goal", goal: held(UP), at: "tipStart", until: "tipStart" },
          {
            type: "goal",
            goal: held(tipped),
            at: "flowStart",
            until: "flowEnd",
          },
          {
            type: "goal",
            goal: held(UP),
            at: "retreatStart",
            until: "retreatStart",
          },
        ],
        back: "end",
        // The pour is placed by its vessels; the body stays on its feet.
        recourse: [],
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: p.source,
        sides: [side],
        from: "start",
        to: "end",
      }),
    ],
  };
}

/*
 * The liquid balance at a second of a pour instance's plan: the volume left in
 * each vessel and what overflowed, the transfer spread evenly from `flowStart`
 * to `flowEnd` and clamped outside them. The plan's own events give the
 * interval, so it follows the instance's tempo.
 * Parameter params: The authored amounts the pour was planned with.
 * Parameter plan: The pour instance's duration and events.
 * Parameter seconds: Seconds from the plan's start.
 * Returns: Millilitres in both vessels and the cumulative overflow.
 * When a volume is out of range or the plan's flow events are missing or out
 * of order.
 */
function liquid(
  params: IAutoMovieMotionHumanPour.IParams,
  plan: Pick<IAutoMovieMotionHumanActionPlan, "duration" | "events">,
  seconds: number,
): IAutoMovieMotionHumanPour.ILiquid {
  volumes(params);
  const share = (name: string): number | null =>
    plan.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === name,
    )?.share ?? null;
  const from: number | null = share("flowStart");
  const to: number | null = share("flowEnd");
  if (
    plan.duration <= 0 ||
    from === null ||
    to === null ||
    from < 0 ||
    to <= from ||
    to > 1
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: seconds,
      reason: "liquid sampling needs ordered flow events from a pour plan",
      fix: "give action-relative seconds and the corresponding pour plan",
    });
  const start: number = plan.duration * from;
  const end: number = plan.duration * to;
  const amount: number =
    params.transferMl *
    Math.max(0, Math.min(1, (seconds - start) / (end - start)));
  const caught: number = Math.min(amount, params.capacityMl - params.targetMl);
  return {
    sourceMl: params.sourceMl - amount,
    targetMl: params.targetMl + caught,
    spillMl: amount - caught,
  };
}

/*
 * Admit the authored stages, tilt, gap and volumes.
 */
function admit(p: IAutoMovieMotionHumanPour.IParams, tempo: number): void {
  volumes(p);
  const stages: readonly number[] = [
    p.timing.approach,
    p.timing.tip,
    p.timing.flow,
    p.timing.right,
    p.timing.retreat,
  ];
  if (stages.some((seconds: number): boolean => seconds < 0.2 || seconds > 3))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "timing",
      value: p.timing,
      feasible: { kind: "range", minimum: 0.2, maximum: 3, unit: "s" },
      reason: "each of the five stages needs 0.2 to 3 seconds",
      fix: "lengthen or shorten the stage out of range",
    });
  const total: number = stages.reduce((sum, seconds) => sum + seconds, 0);
  if (total > 10 || tempo <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "timing",
      value: p.timing,
      feasible: { kind: "range", minimum: null, maximum: 10, unit: "s" },
      reason:
        "the five authored stages need at most 10 seconds and a positive tempo",
      fix: "shorten the stages or give a positive tempo",
    });
  if (p.tilt < 35 || p.tilt > 90)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "tilt",
      value: p.tilt,
      feasible: { kind: "range", minimum: 35, maximum: 90, unit: "degrees" },
      reason: `a ${p.tilt} degree tilt is outside the 35 to 90 degrees a pour tips by`,
      fix: "author a tilt from 35 to 90 degrees",
    });
  if (p.gap < 0.04 || p.gap > 0.18)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "gap",
      value: p.gap,
      feasible: { kind: "range", minimum: 0.04, maximum: 0.18, unit: "m" },
      reason: `a ${p.gap} m lip gap is outside the 0.04 to 0.18 m a pour keeps`,
      fix: "author a lip gap from 0.04 to 0.18 m",
    });
}

/*
 * Admit the volumes before any arithmetic.
 */
function volumes(p: IAutoMovieMotionHumanPour.IParams): void {
  if (
    p.transferMl <= 0 ||
    p.transferMl > p.sourceMl ||
    p.targetMl < 0 ||
    p.capacityMl <= 0 ||
    p.targetMl > p.capacityMl
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transferMl",
      value: p.transferMl,
      reason:
        "the pour needs volumes, enough liquid in the source and a recipient filled no higher than its capacity",
      fix: "supply the initial fills and capacity in millilitres and discharge at most the available source volume",
    });
}

/*
 * Refuse an entry that does not stand on both feet.
 */
function standing(context: IAutoMovieMotionHumanActionContext): void {
  const on = (part: string): boolean =>
    context.entry.supports.some(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === part && support.support.kind === "ground",
    );
  if (
    context.carrier !== undefined ||
    context.entry.base.kind !== "standing" ||
    !on("leftFoot") ||
    !on("rightFoot")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      reason: "pouring needs a standing entry with both feet supported",
      fix: "stage the pour after standing with the source in hand",
    });
}

/*
 * Refuse a source that is not a movable rigid vessel with a rim lip.
 */
function movable(source: IAutoMovieMotionHumanProp): void {
  if (
    source.fixed === true ||
    source.motion !== undefined ||
    source.point !== undefined ||
    (source.hasArticulations ?? source.articulate !== undefined) ||
    rim(source) === undefined
  )
    throw vessel(
      "source",
      source.subject,
      "the source needs a rigid rim lip and a movable body",
    );
}

/*
 * The admitted mouth and the reader that can certify its placement.
 */
interface IRecipient {
  reader: IAutoMovieMotionHumanPropReader;
  opening: IAutoMovieRigidTransform;
}

/*
 * Read the opening of a distinct, fixed, rigid vessel with an upright
 * circular mouth 5 to 150 mm in radius. Refuse other recipients.
 */
function recipient(
  context: IAutoMovieMotionHumanActionContext,
  source: string,
  subject: string,
): IRecipient {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const target: IAutoMovieMotionHumanProp = reader.prop;
  const mouth: IAutoMovieAffordance | undefined = target.affordances?.find(
    (site: IAutoMovieAffordance): boolean =>
      site.id === "mouth" && site.kind === "socket" && site.rides === undefined,
  );
  const edge: IAutoMovieAffordance | undefined = rim(target);
  if (
    source === target.subject ||
    target.fixed !== true ||
    target.motion !== undefined ||
    target.worn !== undefined ||
    target.mounted !== undefined ||
    target.point !== undefined ||
    (target.hasArticulations ?? target.articulate !== undefined) ||
    mouth === undefined ||
    edge === undefined
  )
    throw vessel(
      "target",
      target.subject,
      "the distinct recipient needs a fixed rigid mouth socket and a rim lip",
    );
  const opening: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: { type: "site", entity: subject, site: "mouth" },
      seconds: 0,
    },
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    edge.frame.translation,
    mouth.frame.translation,
  );
  const radius: number = Math.hypot(across.x, across.z);
  if (
    AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(opening.rotation, UP),
      UP,
    ) < UPRIGHT ||
    Math.abs(across.y) > 0.005 ||
    radius < 0.005 ||
    radius > 0.15
  )
    throw vessel(
      "target",
      subject,
      "the recipient needs an upright circular opening with a rim 5 to 150 mm from its mouth centre",
    );
  return { reader, opening };
}

/*
 * The rigid rim lip a vessel declares.
 */
function rim(
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieAffordance | undefined {
  return prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean =>
      site.id === "lip" && site.kind === "ledge" && site.rides === undefined,
  );
}

/*
 * The refusal naming the vessel feature that must change.
 */
function vessel(
  axis: "source" | "target",
  value: string,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix:
      axis === "source"
        ? "hold an upright rigid vessel by a suitable grip before pouring"
        : "place a fixed upright recipient with a mouth socket and rim lip",
  });
}
