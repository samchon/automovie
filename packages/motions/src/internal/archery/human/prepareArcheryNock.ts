import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanArchery } from "../../../archery/AutoMovieMotionHumanArchery";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanDefaults } from "../../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

/**
 * Seat a held arrow's `nock` socket onto the held bow's `nock` socket and
 * transfer custody to a mount on the bowstring.
 */
export function prepareArcheryNock(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanArchery.INock>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    bow,
    arrow,
    hand = "right",
  }: AutoMovieMotionHumanArchery.INock = context.params;
  const bowHand: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  if (context.params.duration !== undefined) {
    const duration: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange("duration", context.params.duration, {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      });
    if (!duration.success) return humanValidationFailure(context, duration.errors);
  }
  const loadDefault: IAutoMovieMotionHumanDefault.INumbered | undefined =
    context.params.hold === undefined
      ? AutoMovieMotionHumanDefaults.number(context, { key: "grip.load" })
      : undefined;
  const hold: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    context.params.hold ?? loadDefault!.value,
    { kind: "range", minimum: 0, maximum: null, unit: "s" },
  );
  if (!hold.success) return humanValidationFailure(context, hold.errors);

  const nockTarget: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: bow,
    site: "nock",
  };
  const measured: ReturnType<
    ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>
  > | undefined =
    context.params.duration === undefined
      ? AutoMovieMotionHumanReach.prepareMeasure(context, {
          limb: hand === "left" ? "leftArm" : "rightArm",
          side: hand,
          target: nockTarget,
          effector: { type: "held", prop: arrow, site: "nock" },
        })(0)
      : undefined;
  if (measured?.success === false) return measured;

  const openDefault: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.open" });
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "approach" | "nocked" | "release"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      {
        name: "approach",
        length:
          context.params.duration !== undefined
            ? context.params.duration
            : {
                type: "aimed",
                reach: measured!.value.travel,
                target: 0,
              },
        event: false,
      },
      { name: "nocked", length: hold.value, fixed: true },
      { name: "release", length: openDefault.value, fixed: true },
    ],
  });
  if (!clock.success)
    return measured === undefined
      ? clock
      : withContactWarnings(clock, measured);

  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "nocked" | "release" | "end"
  > = clock.value;
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const base: IAutoMovieMotionHumanPreparedPart = {
    ...entered,
    defaults: [
      ...entered.defaults,
      openDefault.use,
      ...(loadDefault === undefined ? [] : [loadDefault.use]),
    ],
  };

  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanCustody.prepareCarry(context, {
          phases,
          prop: bow,
          sides: [bowHand],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanCustody.place(context, {
          phases,
          prop: arrow,
          side: hand,
          via: "nock",
          target: { type: "mount", entity: bow, site: "nock" },
          start: "start",
          time: "nocked",
          holdEnd: "release",
          end: "end",
          setback: 0,
          retreat: 0,
        }),
      ],
      decisive: "nocked",
      overlay: true,
      yields: ["head"],
    }),
    ...(measured === undefined ? [] : [measured]),
    clock,
  );
}
