import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { actBySide } from "../guard-pose/actBySide";
import { interrupts } from "../held-prop/hand-to-face/interrupts";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import { performLayered } from "../layered-action/performLayered";
import type { ITouchStroke } from "../touch-contact/ITouchStroke";
import { TOUCH_STROKES } from "../touch-contact/TOUCH_STROKES";
import { touchSpread } from "../touch-contact/touchSpread";
import { handToFaceMirrored } from "./handToFaceMirrored";
import { ROWS } from "./hand-to-face-rows/ROWS";
import { locateFaceTask } from "./locateFaceTask";

type Instant =
  | "start"
  | "approach"
  | "ready"
  | "strokeStart"
  | "strokeEnd"
  | "release"
  | "relax"
  | "end";

/**
 * Bring a hand, a held prop or a mimed tool to the face, work there and go back.
 *
 * The phases are the drinking task's: reach and transport to the face, the task,
 * the transport back (Alt Murphy et al. 2006, 2011).
 */
export function playFaceTask(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanHandToFace.IParams = context.params;
  const row: IAutoMovieMotionHumanHandToFaceRows.IRow =
    typeof p.kind === "string"
      ? ROWS[p.kind]
      : p.kind.type === "named"
        ? ROWS[p.kind.name]
        : p.kind.row;
  return performLayered<Instant>(
    context,
    { ...declareFaceTask(p, row, false), overlay: true },
    row.region === null && row.view !== "level"
      ? ["walk", declareFaceTask(p, row, true)]
      : undefined,
  );
}

/** Declare a complete clock and its goals for one viewing posture. */
function declareFaceTask(
  p: IAutoMovieMotionHumanHandToFace.IParams,
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  walking: boolean,
): Omit<ILayeredAction<Instant>, "overlay" | "chained"> {
  const point: string | undefined = p.point ?? row.point;
  const form: ITouchStroke = TOUCH_STROKES[row.kind];
  const still: boolean =
    p.strokeSeconds === 0 ||
    (form.seconds === undefined && form.speed === undefined);
  const count: number = p.count ?? row.count;
  const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    p.hand ??
    (p.prop === undefined
      ? { type: "dominant", limb: "hand" }
      : { type: "holder", prop: p.prop });

  function goal(
    side: AutoMovieHumanSide,
    region: AutoMovieHumanoidRegion | null,
    prop: string | undefined,
  ): IAutoMovieMotionHumanEffectorGoal {
    const target: IAutoMovieMotionHumanEffectorGoal["target"] = locateFaceTask(
      row,
      region,
      side,
      walking,
    );
    if (prop === undefined)
      return {
        effector: {
          type: "implied",
          side,
          surface: row.effector.surface,
          ...(row.effector.tool === undefined
            ? {}
            : { tool: row.effector.tool }),
          ...(row.effector.facing === undefined
            ? {}
            : { facing: row.effector.facing }),
          ...(row.effector.along === undefined
            ? {}
            : { along: row.effector.along }),
        },
        target,
        align: "contact",
      };
    if (p.aim === undefined || point === undefined)
      return {
        effector: {
          type: "held",
          prop,
          ...(point === undefined ? {} : { site: point }),
        },
        target,
        align: "contact",
      };
    // The prop's line from the face to its aiming site points at the target.
    return {
      effector: {
        type: "held",
        prop,
        site: point,
        axis: { from: point, to: p.aim.site },
      },
      target: {
        type: "proportional",
        of: { type: "aimed", at: target, toward: p.aim.target, roll: target },
        facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
      },
      align: "frame",
    };
  }

  /** The kind's stroke along the row's tangent, which is the place's +Z. */
  function stroke(
    from: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanRepeat.IStroke {
    function amplitude(
      measure: "lift" | "travel",
    ): IAutoMovieMotionFrameTargetProportional.IDistance {
      return {
        shares: { hand: form[measure] ?? 0 },
        factor: touchSpread(row.kind, measure, 1),
      };
    }
    return {
      type: "between",
      from,
      to: {
        ...from,
        target: {
          type: "proportional",
          of: from.target,
          y: amplitude("lift"),
          z: amplitude("travel"),
        },
      },
    };
  }

  function arm(
    side: AutoMovieHumanSide,
    region: AutoMovieHumanoidRegion | null,
    prop: string | undefined,
  ): Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases"> {
    const placed: IAutoMovieMotionHumanEffectorGoal = goal(side, region, prop);
    return {
      side,
      elbow: { type: "strain" },
      recourse: ["lean"],
      ...(prop === undefined ? { shape: row.effector.shape } : {}),
      stages: [
        ...(p.other === undefined
          ? []
          : [{ type: "goal" as const, goal: placed, start: "ready" as const }]),
        ...(still
          ? []
          : [
              {
                type: "stroke" as const,
                stroke: stroke(placed),
                effector: placed.effector,
                count,
                start: "strokeStart" as const,
                end: "strokeEnd" as const,
              },
            ]),
        {
          type: "goal",
          goal: placed,
          start: still && p.other === undefined ? "strokeStart" : "strokeEnd",
          end: "relax",
        },
      ],
      back: "end",
    };
  }

  /** A vessel is drunk from and a phone laid on the ear as wholes. */
  function reach(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> {
    if (row.region !== null && (row.upright === true || row === ROWS.phone))
      return AutoMovieMotionHumanReach.face({
        side,
        region: handToFaceMirrored(row.region, side),
        contact: row.upright === true ? "drink" : "phone",
        start: "strokeStart",
        end: "relax",
        ...(p.prop === undefined ? {} : { prop: p.prop }),
      });
    const acting: ReturnType<typeof arm> = arm(side, row.region, p.prop);
    if (row.other === undefined) return AutoMovieMotionHumanReach.arm(acting);
    return AutoMovieMotionHumanReach.both(
      side === "left"
        ? { left: acting, right: arm("right", row.region, undefined) }
        : { left: arm("left", row.region, undefined), right: acting },
    );
  }

  function acting(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return typeof hand === "string" ? act(hand) : actBySide(hand, act);
  }

  function timed(
    length: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.Length {
    return typeof hand === "string"
      ? length(hand)
      : { type: "sided", by: hand, left: length("left"), right: length("right") };
  }

  /** The time one hand takes to a goal, whichever side acts. */
  function transport(
    of: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanEffectorGoal,
    other: boolean,
  ): IAutoMovieMotionHumanPhases.Length {
    return timed((side) => {
      const moving: AutoMovieHumanSide = other ? opposite(side) : side;
      const { target, effector }: IAutoMovieMotionHumanEffectorGoal = of(moving);
      return {
        type: "transport",
        reach: AutoMovieMotionHumanReach.travel({
          limb: `${moving}Arm`,
          side: moving,
          target,
          effector,
        }),
      };
    });
  }

  /** The time of the repetitions at the face. */
  function strokes(): IAutoMovieMotionHumanPhases.Length {
    if (still) return 0;
    if (form.seconds !== undefined)
      return { type: "part", of: form.seconds, share: count };
    return timed((side) => {
      const from: IAutoMovieMotionHumanEffectorGoal = goal(
        side,
        row.region,
        p.prop,
      );
      return AutoMovieMotionHumanRepeat.length(
        AutoMovieMotionHumanRepeat.of({
          stroke: stroke(from),
          effector: from.effector,
          count,
          start: "strokeStart",
          end: "strokeEnd",
          ...(form.speed === undefined ? {} : { speed: form.speed }),
        }),
      );
    });
  }

  const travel: IAutoMovieMotionHumanPhases.Length = transport(
    (side) => goal(side, row.region, p.prop),
    false,
  );
  const { prop, other }: IAutoMovieMotionHumanHandToFace.IParams = p;
  const support: IAutoMovieMotionHumanPhases.Length | undefined =
    prop === undefined || other === undefined
      ? undefined
      : transport(
          (side) => ({
            effector: { type: "hand", side, surface: "grip" },
            target: { type: "site", entity: prop, site: other },
          }),
          true,
        );

  return {
    family: "handToFace",
    decisive: row.at,
    interrupts,
    timing: {
      phases: [
        { name: "approach", length: travel, event: false },
        ...(support === undefined
          ? []
          : [{ name: "ready" as const, length: support }]),
        {
          name: "strokeStart",
          length:
            p.strokeSeconds ??
            (support !== undefined
              ? { type: "default", key: "press.hold" }
              : strokes()),
          fixed: true,
        },
        { name: "strokeEnd", length: dwell(p.hold ?? row.hold), still: true },
        ...(support === undefined
          ? []
          : [{ name: "release" as const, length: support }]),
        { name: "relax", length: travel },
      ],
      names: {
        [support === undefined ? "strokeStart" : "ready"]: row.at,
        strokeEnd: "taskEnd",
      },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body:
      row.head === 0 || row.upright === true
        ? []
        : [
            AutoMovieMotionHumanPose.add<Instant>({
              start: "start",
              end: "end",
              rise: { start: "start", end: "strokeStart" },
              fall: { start: "relax", end: "end" },
              angles: {
                neck: [row.head / 2, 0, 0],
                head: [row.head / 2, 0, 0],
              },
            }),
          ],
    limbs: [acting(reach)],
    effects: [
      ...(prop === undefined
        ? []
        : [
            acting((side) =>
              AutoMovieMotionHumanCustody.prepareCarry({
                prop,
                sides: [side],
                start: "start",
                end: "end",
              })),
          ]),
      ...(prop === undefined || other === undefined
        ? []
        : [
            acting((side) =>
              AutoMovieMotionHumanGrip.on({
                target: { type: "site", entity: prop, site: other },
                side: opposite(side),
                start: "ready",
                time: "strokeStart",
                release: "release",
                back: "relax",
                take: false,
              })),
          ]),
    ],
  };
}

function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** The time at the face, drawn evenly between the author's bounds if given two. */
function dwell(
  hold: IAutoMovieMotionHumanHandToFace.HoldInput,
): IAutoMovieMotionHumanPhases.Length {
  if (typeof hold === "number") return hold;
  return hold.type === "seconds"
    ? hold.duration
    : {
        type: "between",
        key: "seconds",
        minimum: hold.between.minimumDuration,
        maximum: hold.between.maximumDuration,
        source: {
          type: "provisional",
          missing: "the bounds are the author's own",
        },
      };
}
