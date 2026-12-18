import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropHold,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { transferEvent } from "../../custody/transferEvent";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanGripFingers } from "../../partner-exchange/prepareHumanGripFingers";
import { humanCustodyGrip } from "../../prop-custody/humanCustodyGrip";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";

/**
 * Give a prop another holder at one instant, without moving a body.
 *
 * The holder's grip ends where the new one begins, so the prop has one carrier
 * at every second. A hand keeps the digits shown beneath the operation at that
 * second. A mounted prop keeps the offset it has from the socket then.
 *
 * When the new holder is another performer, this performer's plan only ends its
 * own grip. The other performer declares the same transfer to take the prop.
 *
 * @param context The performer and the parts prepared beneath the operation.
 * @param phases The clock that names the transfer's instant.
 * @param props The prop, its new holder and the instant.
 * @param path The operand's address, for the findings.
 * @returns The change of holder, or an `affordance` finding when the prop
 *   places itself, the taking hand is full, the socket is missing or this
 *   performer gives a prop it does not hold.
 */
export function prepareCustodyTransfer<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanCustody.ITransfer<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { prop, to } = props;
  const time: number = phases.time(props.time);
  const film: number = context.offset + time;
  const ratio: number = phases.end === 0 ? 0 : time / phases.end;
  const binding: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    prop,
    time,
  );
  if (!binding.success) return binding;
  const moving: IAutoMovieMotionHumanProp = binding.value.prop;
  if (moving.fixed === true || moving.motion !== undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: `${path}.props.prop`,
      value: prop,
      reason: `${prop} has its own placement, which a new holder cannot carry`,
      fix: "transfer a loose, held or mounted prop",
    }, film);
  const { holds } = context.entry;
  const losing: AutoMovieHumanSide | undefined = holds.left === prop
    ? "left"
    : holds.right === prop
      ? "right"
      : undefined;
  const kept: IAutoMovieMotionHumanPreparedPart["contacts"] = losing === undefined
    ? []
    : [humanCustodyGrip(losing, prop, 0, ratio)];

  if (to.type === "mount") {
    if (to.entity === prop)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.props.to.entity`,
        value: to.entity,
        reason: "a prop cannot carry itself",
        fix: "name a separate receiving prop",
      }, film);
    const carrier: ReturnType<typeof readHumanPropBinding> =
      readHumanPropBinding(context, to.entity, time);
    if (!carrier.success) return carrier;
    const sites: readonly IAutoMovieAffordance[] =
      carrier.value.prop.affordances ?? [];
    if (!sites.some(({ id }: IAutoMovieAffordance): boolean => id === to.site))
      return refuseHumanMotion({
        kind: "affordance",
        axis: `${path}.props.to.site`,
        value: to.site,
        feasible: {
          kind: "alternatives",
          values: sites.map(({ id }: IAutoMovieAffordance): string => id),
        },
        reason: `${to.entity} has no contact called ${to.site}`,
        fix: "name a contact the receiving prop declares",
      }, film);
    return {
      success: true,
      value: prepareHumanPart({
        contacts: kept,
        mounts: [{ prop, onto: to.entity, point: to.site, start: ratio }],
      }),
    };
  }

  if (to.subject !== undefined && to.subject !== context.subject)
    return losing === undefined
      ? refuseHumanMotion({
          kind: "affordance",
          axis: `${path}.props.prop`,
          value: prop,
          reason: `${context.subject} does not hold ${prop} for ${to.subject} to take`,
          fix: `declare the transfer on ${to.subject}, or on the performer who holds the prop`,
        }, film)
      : { success: true, value: prepareHumanPart({ contacts: kept }) };

  const occupied: string | undefined = holds[to.side];
  if (occupied !== undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: `${path}.props.to.side`,
      value: to.side,
      reason: `the ${to.side} hand already holds ${occupied}`,
      fix: "free the taking hand before the transfer",
    }, film);
  const beneath: IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> =
    prepareHumanBeneathObservation(context)(time);
  if (!beneath.success) return beneath;
  const events: IAutoMovieResult<readonly IAutoMovieMotionEvent[], IAutoMovieMotionError, null> =
    transferEvent(phases.events(), "taken", time, film);
  if (!events.success) return withContactWarnings(events, beneath);
  const hold: IAutoMovieMotionPropHold = {
    side: to.side,
    prop,
    start: ratio,
    fingers: prepareHumanGripFingers(to.side)(
      AutoMovieMotionHumanPosture.prepareDisplay(context.body)(beneath.value),
    ),
  };
  return withContactWarnings({
    success: true,
    value: prepareHumanPart({
      events: events.value,
      contacts: [...kept, humanCustodyGrip(to.side, prop, ratio, 1)],
      holds: [hold],
    }),
  }, beneath, events);
}
