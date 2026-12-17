import { AutoMovieCoreMath, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import type { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../../compose/readMotionHumanHeld";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { humanCustodyGrip } from "../../prop-custody/humanCustodyGrip";
import { prepareHumanCustodyPlaced } from "../../prop-custody/prepareHumanCustodyPlaced";

/**
 * Rotation placing a bow's `nock` socket (`+X` up the stave, `+Y` toward the
 * archer's string side, `+Z` across the stave) upright in front of the chest
 * (`+X` left, `+Y` up, `+Z` forward).
 */
const ARCHERY_NOCK_CHEST_ROTATION: IAutoMovieQuaternion =
  AutoMovieCoreMath.quaternionFromBasis(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: -1, y: 0, z: 0 },
  );

/**
 * Rotation placing a pinched arrow's `nock` socket (`+Y` toward tail = `-Z`
 * chest so the shaft points forward through the bow, rotated 180 deg about the
 * shaft axis so the drawing hand stays upright from the quiver draw without
 * crossing a wrist swivel discontinuity).
 */
const ARCHERY_ARROW_NOCK_CHEST_ROTATION: IAutoMovieQuaternion =
  AutoMovieCoreMath.quaternionFromBasis(
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
  );

/**
 * Bring the bow hand slightly inward in front of the chest, seat a held
 * arrow's `nock` socket onto the bow's `nock` socket there, and transfer
 * custody of the arrow to a mount on the bowstring.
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
    if (!duration.success)
      return humanValidationFailure(context, duration.errors);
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

  const heldArrow: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    hand,
    arrow,
  );
  if (!heldArrow.success) return noHumanMotionValue(heldArrow);

  const armLength: number = AutoMovieMotionHumanFrame.distance(
    context,
    "arm",
    1,
  );
  const bowSideSign: number = bowHand === "left" ? 1 : -1;
  const nockPosition = {
    x: bowSideSign * 0.08 * armLength,
    y: 0.04 * armLength,
    z: 0.34 * armLength,
  };
  const nockStation: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "link", link: "chest" },
    transform: {
      position: nockPosition,
      rotation: ARCHERY_NOCK_CHEST_ROTATION,
    },
  };
  const arrowNockStation: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "link", link: "chest" },
    transform: {
      position: nockPosition,
      rotation: ARCHERY_ARROW_NOCK_CHEST_ROTATION,
    },
  };

  const measured: ReturnType<
    ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>
  > | undefined =
    context.params.duration === undefined
      ? AutoMovieMotionHumanReach.prepareMeasure(context, {
          limb: hand === "left" ? "leftArm" : "rightArm",
          side: hand,
          target: nockStation,
          effector: { type: "held", prop: arrow, site: "nock" },
        })(0)
      : undefined;
  if (measured?.success === false)
    return withContactWarnings(noHumanMotionValue(measured), heldArrow);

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
    return withContactWarnings(
      clock,
      heldArrow,
      ...(measured === undefined ? [] : [measured]),
    );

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

  const track: "frozen" | "live" =
    context.carrier === undefined ? "frozen" : "live";
  const releaseTime: number = phases.time("release");
  const placed: ReturnType<typeof prepareHumanCustodyPlaced> =
    prepareHumanCustodyPlaced(
      context,
      arrow,
      { type: "mount", entity: bow, site: "nock" },
      undefined,
      releaseTime / phases.end,
      context.offset + releaseTime,
    );
  if (!placed.success)
    return withContactWarnings(
      noHumanMotionValue(placed),
      heldArrow,
      ...(measured === undefined ? [] : [measured]),
      clock,
    );

  const arrowShaftAxis = AutoMovieCoreQuaternion.rotateVector(
    heldArrow.value.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );

  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side: bowHand,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "held", prop: bow, site: "nock" },
                target: nockStation,
                align: "frame",
                track,
              },
              start: "nocked",
              end: "end",
            },
          ],
          start: "start",
          ...(context.carrier === undefined ? {} : { recourse: [] }),
        }),
        AutoMovieMotionHumanCustody.prepareCarry(context, {
          phases,
          prop: bow,
          sides: [bowHand],
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side: hand,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "held", prop: arrow, site: "nock" },
                target: arrowNockStation,
                align: "frame",
                freedom: {
                  type: "cylinder",
                  axis: arrowShaftAxis,
                },
                track,
              },
              start: "nocked",
              end: "release",
            },
          ],
          start: "start",
          ...(context.carrier === undefined ? { back: "end" } : { recourse: [] }),
        }),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side: hand,
          shape: "relaxed",
          start: "release",
          end: "end",
        }),
        {
          success: true,
          value: prepareHumanPart({
            contacts: [
              humanCustodyGrip(hand, arrow, 0, releaseTime / phases.end),
            ],
            ...placed.value,
          }),
        },
      ],
      decisive: "nocked",
      overlay: true,
      yields: ["head"],
    }),
    heldArrow,
    ...(measured === undefined ? [] : [measured]),
    clock,
    placed,
  );
}
