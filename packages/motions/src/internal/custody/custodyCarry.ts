import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/motionHumanHeld";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { prepareHumanLevelTrack } from "../prepared-tracks/prepareHumanLevelTrack";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Keeps a held prop in its hands through a window, turned with the hand or
 * kept upright.
 */
export function custodyCarry<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return requireHumanValidation(prepareCustodyCarry(context, props));
}

/** Prepare a carried prop only when each authored hand has its grip at entry. */
export function prepareCustodyCarry<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const motionEnd: number = props.phases.end;
  const helds: IAutoMovieMotionHumanHeld.IHeld[] = [];
  const errors: IAutoMovieMotionError[] = [];
  for (const side of props.sides) {
    const held: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(context, side, props.prop);
    if (held.success) helds.push(held.value);
    else errors.push(...held.errors);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  const value: ReturnType<typeof prepareHumanPart> = prepareHumanPart({
    tracks: props.orientation === "upright"
      ? helds.map((held) =>
          prepareHumanLevelTrack({
            start,
            end,
            bone: `${held.side}Hand`,
            axis: AutoMovieEngineQuaternion.rotateVector(held.frame.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          }),
        )
      : [],
    contacts: helds.map(
      (held: IAutoMovieMotionHumanHeld.IHeld): IAutoMovieMotionHumanPreparedContact =>
        humanCustodyGrip(
          held.side,
          props.prop,
          start / motionEnd,
          end / motionEnd,
        ),
    ),
    holds: helds.map(
      (held: IAutoMovieMotionHumanHeld.IHeld): IAutoMovieMotionHumanPreparedHold => ({
        ...humanHeldHold(context, held),
        start: start / motionEnd,
      }),
    ),
  });
  return { success: true, value };
}
