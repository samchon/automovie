import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import type { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Reach to an arrow in a quiver, pinch it by its nock grip, lift it clear
 * along the quiver or body frame, and retain custody for nocking.
 */
export function prepareArcheryQuiverDraw(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanArchery.IQuiverDraw>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    arrow,
    quiver,
    bow,
    hand = "right",
    site = "nockGrip",
  }: AutoMovieMotionHumanArchery.IQuiverDraw = context.params;
  const bowHand: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const liftDefault: IAutoMovieMotionHumanDefault.INumbered | undefined =
    context.params.lift === undefined
      ? AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" })
      : undefined;
  const lift: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "lift",
    context.params.lift ?? liftDefault!.value,
    { kind: "range", minimum: 0, maximum: null, unit: "m" },
  );
  if (!lift.success) return humanValidationFailure(context, lift.errors);

  const gripTarget: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: arrow,
    site,
  };
  const measured: ReturnType<
    ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasureFrame>
  > = AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: gripTarget,
  })(0);
  if (!measured.success) return measured;

  const width: ReturnType<typeof AutoMovieMotionHumanGrip.width> =
    AutoMovieMotionHumanGrip.width(context, {
      target: gripTarget,
      side: hand,
      grip: "precision",
    });
  if (!width.success) return withContactWarnings(width, measured);

  const loading: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.load" });
  const lifting: boolean = lift.value > 0;
  const clock: IAutoMovieResult<
    IAutoMovieMotionHumanPhases<string>,
    IAutoMovieMotionError,
    null
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      {
        name: "reach",
        length: {
          type: "aimed",
          reach: measured.value.measured.travel,
          target: width.value,
        },
        event: false,
      },
      {
        name: "gripClosed",
        length: loading.value,
        still: true,
        event: false,
      },
      ...(lifting
        ? [
            {
              name: "liftOff",
              length: { type: "aimed" as const, reach: lift.value, target: 0 },
            },
          ]
        : []),
    ],
    names: { end: "drawn" },
  });
  if (!clock.success) return withContactWarnings(clock, measured, width);

  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const carry: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "carry",
    side: hand,
  };
  const clearTarget: IAutoMovieMotionFrameTarget =
    quiver !== undefined
      ? {
          type: "offset",
          of: { type: "site", entity: quiver, site: "socket" },
          transform: {
            position: { x: 0, y: lift.value, z: 0 },
            rotation: IDENTITY,
          },
        }
      : carry;

  const stages: IAutoMovieMotionHumanReach.IStage<string>[] = lifting
    ? [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: arrow, site },
            target: clearTarget,
            align: "frame",
          },
          start: "end",
        },
      ]
    : [];

  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const base: IAutoMovieMotionHumanPreparedPart = {
    ...entered,
    defaults: [
      ...entered.defaults,
      loading.use,
      ...(liftDefault === undefined ? [] : [liftDefault.use]),
    ],
  };

  const parts: ReturnType<typeof AutoMovieMotionHumanGrip.on>[] = [
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: gripTarget,
      side: hand,
      grip: "precision",
      time: "gripClosed",
      take: true,
      stages,
      ...(context.carrier === undefined ? {} : { recourse: ["turn"] }),
    }),
  ];
  if (bow !== undefined) {
    parts.push(
      AutoMovieMotionHumanCustody.prepareCarry(context, {
        phases,
        prop: bow,
        sides: [bowHand],
        start: "start",
        end: "end",
      }),
    );
  }

  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts,
      decisive: "gripClosed",
      overlay: true,
      yields:
        bow === undefined
          ? [
              "head",
              bowHand === "left" ? "leftArm" : "rightArm",
              bowHand === "left" ? "leftHand" : "rightHand",
            ]
          : ["head"],
    }),
    measured,
    width,
    clock,
  );
}
