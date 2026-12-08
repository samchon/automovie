import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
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
): IAutoMovieMotionHumanPreparedPart {
  const { phases, pin, pull, side, start, first, transfer, finish }: typeof props =
    props;
  const before: number = phases.time(start);
  const contact: number = phases.time(first);
  const change: number = phases.time(transfer);
  const done: number = phases.time(finish);
  if (before < 0 || before >= contact || contact >= change || change >= done || done > phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [before, contact, change, done],
      reason: "the two zipper strokes require ordered contacts and positive time",
      fix: "order start, first, transfer and finish within the action",
    });
  if (context.entry.holds.left !== undefined || context.entry.holds.right !== undefined)
    fastenAffordance("side", context.entry.holds, "both hands must be free", "free the pin and pull hands");
  const subject: string | undefined = pull.pull[0].entity;
  if (subject === undefined || [...pin.pull, ...pull.pull].some(({ entity }) => entity !== subject))
    fastenAffordance("pull", subject, "the pin and pull must belong to one fixture", "name the same fixed prop on all four faces");
  const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
    context,
    subject,
    "pull",
  );
  const insert: IZipSlider = slider(reader, pin.articulation);
  const draw: IZipSlider = slider(reader, pull.articulation);
  if (insert.site.id === draw.site.id)
    fastenAffordance("pin", insert.site.id, "the pin and pull must travel independently", "give the retainer pin its own slider");
  admitGuide(reader, props, insert, draw);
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
    fastenAffordance(
      "fastener.state",
      { pin: pinAt, pull: pullAt, atTransfer },
      "closing requires both parts at their open stops and opening requires an engaged pin",
      "stage the matching entry state and leave both sliders to this action",
    );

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
  return joinHumanParts([
    ...ends.map(({ fastener, hand, time, stop, travel }): IAutoMovieMotionHumanPreparedPart => ({
      ...prepareHumanHandFasten(context, {
        phases,
        side: hand,
        fastener: { ...fastener, type: "zip", travel },
        start,
        time,
        holdEnd: stop,
      }),
      events: [],
    })),
    prepareHumanPart({
      events: [
        { name: closing ? "pinHeld" : "pullHeld", time: contact },
        { name: closing ? "pinSeated" : "pullReturned", time: change },
        { name: closing ? "zipClosed" : "pinRemoved", time: done },
      ],
    }),
  ]);
}
