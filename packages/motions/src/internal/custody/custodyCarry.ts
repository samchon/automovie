import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { prepareHumanLevelTrack } from "../prepared-tracks/prepareHumanLevelTrack";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";

/**
 * Keeps a held prop in its hands through a window, turned with the hand or
 * kept upright.
 */
export function custodyCarry<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const motionEnd: number = props.phases.end;
  const helds: readonly IAutoMovieMotionHumanHeld.IHeld[] = props.sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanHeld.IHeld =>
      motionHumanHeld(context, side, props.prop),
  );
  return prepareHumanPart({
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
}
