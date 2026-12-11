import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanHandFasten } from "../prepared-tracks/prepareHumanHandFasten";
import { fastenAffordance } from "./prepare-human-fasten-geometry/fastenAffordance";
import { fixedFastenProp } from "./prepare-human-fasten-geometry/fixedFastenProp";
import type { IZipSlider } from "./prepare-human-separating-zip/IZipSlider";
import type { IZipWork } from "./prepare-human-separating-zip/IZipWork";
import { admitGuide } from "./prepare-human-separating-zip/admitGuide";
import { slider } from "./prepare-human-separating-zip/slider";

/** Seat the pin before drawing the pull, or return the pull before extraction. */
export function prepareHumanSeparatingZip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { phases, pin, pull, side, start, first, transfer, finish }: typeof props =
    props;
  const before: number = phases.time(start);
  const contact: number = phases.time(first);
  const change: number = phases.time(transfer);
  const done: number = phases.time(finish);
  if (before < 0 || before >= contact || contact >= change || change >= done || done > phases.end)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "times",
      value: [before, contact, change, done],
      reason: "the two zipper strokes require ordered contacts and positive time",
      fix: "order start, first, transfer and finish within the action",
    }, context.offset + contact);
  if (context.entry.holds.left !== undefined || context.entry.holds.right !== undefined)
    return refuseHumanMotion({
      kind: "affordance", axis: "side", value: context.entry.holds,
      reason: "both hands must be free", fix: "free the pin and pull hands",
    }, context.offset + before);
  const subject: string | undefined = pull.pull[0].entity;
  if (subject === undefined || [...pin.pull, ...pull.pull].some(({ entity }) => entity !== subject))
    return refuseHumanMotion({
      kind: "affordance", axis: "pull", value: subject,
      reason: "the pin and pull must belong to one fixture", fix: "name the same fixed prop on all four faces",
    }, context.offset + contact);
  const prepared: ReturnType<typeof readHumanValidation<IZipGeometry>> = readHumanValidation(context, (): IZipGeometry => {
    const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(context, subject, "pull");
    const insert: IZipSlider = slider(reader, pin.articulation);
    const draw: IZipSlider = slider(reader, pull.articulation);
    if (insert.site.id === draw.site.id)
      fastenAffordance("pin", insert.site.id, "the pin and pull must travel independently", "give the retainer pin its own slider");
    admitGuide(reader, props, insert, draw);
    return { reader, insert, draw };
  }, contact);
  if (!prepared.success) return prepared;
  const { reader, insert, draw }: IZipGeometry = prepared.value;
  const closing: boolean = props.direction === "close";
  const state: Readonly<Record<string, number>> =
    reader.state?.(context.offset + contact) ?? {};
  const pinAt: number = state[insert.site.id] ?? 0;
  const pullAt: number = state[draw.site.id] ?? 0;
  const deferred: string = closing ? draw.site.id : insert.site.id;
  const atTransfer: number = reader.state?.(context.offset + change)?.[deferred] ?? 0;
  if (
    (closing
      ? pinAt !== 0 || pullAt !== 0
      : pinAt !== insert.travel || pullAt <= 0 || pullAt > draw.travel) ||
    atTransfer !== (closing ? pullAt : pinAt)
  )
    return refuseHumanMotion({
      kind: "affordance", axis: "fastener.state", value: { pin: pinAt, pull: pullAt, atTransfer },
      reason: "closing requires both parts at their open stops and opening requires an engaged pin",
      fix: "stage the matching entry state and leave both sliders to this action",
    }, context.offset + contact);

  const pinHand: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const ends: readonly [IZipWork<Instant>, IZipWork<Instant>] = closing
    ? [
        {
          fastener: pin,
          hand: pinHand,
          time: first,
          stop: transfer,
          travel: insert.travel,
        },
        {
          fastener: pull,
          hand: side,
          time: transfer,
          stop: finish,
          travel: draw.travel,
        },
      ]
    : [
        { fastener: pull, hand: side, time: first, stop: transfer, travel: 0 },
        {
          fastener: pin,
          hand: pinHand,
          time: transfer,
          stop: finish,
          travel: 0,
        },
      ];
  const cues: readonly IAutoMovieMotionEvent[] = [
    { name: closing ? "pinHeld" : "pullHeld", time: contact },
    { name: closing ? "pinSeated" : "pullReturned", time: change },
    { name: closing ? "zipClosed" : "pinRemoved", time: done },
  ];
  const kept: IAutoMovieMotionHumanPreparedPart[] = [];
  const warnings: IAutoMovieMotionError[] = [...(prepared.warnings ?? [])];
  for (const { fastener, hand, time, stop, travel } of ends) {
    const stroke: ReturnType<typeof prepareHumanHandFasten> = prepareHumanHandFasten(context, {
      phases,
      side: hand,
      fastener: { ...fastener, type: "zip", travel },
      start,
      time,
      holdEnd: stop,
    });
    warnings.push(...(stroke.warnings ?? []));
    if (!stroke.success) return {
      ...stroke,
      value: kept.length === 0 ? null : joinHumanParts([...kept, prepareHumanPart({ events: cues.slice(0, 2) })]),
      ...(warnings.length === 0 ? {} : { warnings }),
    };
    kept.push({ ...stroke.value, events: [] });
  }
  const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([...kept, prepareHumanPart({ events: cues })]);
  return warnings.length === 0 ? { success: true, value } : { success: true, value, warnings };
}

interface IZipGeometry {
  reader: IAutoMovieMotionHumanPropReader;
  insert: IZipSlider;
  draw: IZipSlider;
}
