import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanHandFasten } from "../prepared-tracks/prepareHumanHandFasten";
import { fixedFastenProp } from "./prepare-human-fasten-geometry/fixedFastenProp";
import { fastenSite as prepareHumanFastenGeometryFastenSite } from "./prepare-human-fasten-geometry/fastenSite";
import { fastenAffordance } from "./prepare-human-fasten-geometry/fastenAffordance";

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
    refuse("side", context.entry.holds, "both hands must be free", "free the pin and pull hands");
  const subject: string | undefined = pull.pull[0].entity;
  if (subject === undefined || [...pin.pull, ...pull.pull].some(({ entity }) => entity !== subject))
    refuse("pull", subject, "the pin and pull must belong to one fixture", "name the same fixed prop on all four faces");
  const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
    context,
    subject,
    "pull",
  );
  const insert: IZipSlider = slider(reader, pin.articulation);
  const draw: IZipSlider = slider(reader, pull.articulation);
  if (insert.site.id === draw.site.id)
    refuse("pin", insert.site.id, "the pin and pull must travel independently", "give the retainer pin its own slider");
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
    refuse(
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

/** One independently movable positive-travel part. */
interface IZipSlider {
  site: IAutoMovieAffordance;
  travel: number;
  axis: IAutoMovieVector3;
}

interface IZipWork<Instant extends string> {
  fastener: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>["pull"];
  hand: AutoMovieHumanSide;
  time: Instant;
  stop: Instant;
  travel: number;
}

function slider(reader: IAutoMovieMotionHumanPropReader, id: string): IZipSlider {
  const site: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    id,
    "fastener.articulation",
  );
  if (
    site.kind !== "slider" ||
    site.travel === undefined ||
    site.travel <= 0 ||
    (site.reverse ?? 0) !== 0 ||
    !site.parts?.length ||
    site.rides !== undefined ||
    site.follows !== undefined ||
    reader.prop.articulate === undefined
  )
    refuse("fastener.articulation", id, "the part needs an independent rigid slider with positive travel from zero", "bind its geometry to an independent slider");
  return {
    site,
    travel: site.travel,
    axis: AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
  };
}

/**
 * Bound a translating pin in the fixed guide at its two extreme positions.
 *
 * The bounding rectangle inside the circular mouth is a conservative
 * containment test. Its corners move on straight lines, so convexity of
 * the guide bounds the entire stroke from those endpoints.
 */
function admitGuide<Instant extends string>(
  reader: IAutoMovieMotionHumanPropReader,
  props: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>,
  insert: IZipSlider,
  draw: IZipSlider,
): void {
  const mouth: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    props.mouth,
    "mouth",
  );
  const seat: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    props.seat,
    "seat",
  );
  const dock: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    props.dock,
    "dock",
  );
  if (
    mouth.kind !== "circular-aperture" ||
    mouth.radius === undefined ||
    mouth.radius <= 0 ||
    mouth.rides !== undefined ||
    mouth.follows !== undefined ||
    seat.kind !== "socket" ||
    seat.rides !== undefined ||
    seat.follows !== undefined
  )
    refuse("mouth", props.mouth, "the retainer needs a stationary circular entrance and a stationary socket at its bottom", "name the fixed retainer guide and seat");
  const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.inverse(
    {
      position: mouth.frame.translation,
      rotation: mouth.frame.rotation,
    },
  );
  const relative: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const bottom: IAutoMovieVector3 = relative(seat.frame.translation);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    mouth.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const alignment: number = Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  if (
    dock.kind !== "socket" ||
    dock.rides !== draw.site.id ||
    dock.follows !== undefined ||
    AutoMovieEngineVector3.length(relative(dock.frame.translation)) > AutoMovieEngineFilmTolerance.SITE ||
    AutoMovieEngineVector3.dot(draw.axis, normal) < alignment
  )
    refuse("dock", props.dock, "the pull must dock on the guide and move outward along the teeth", "put its moving dock at the guide entrance at zero travel");
  if (
    bottom.y >= -AutoMovieEngineFilmTolerance.RIGID ||
    Math.hypot(bottom.x, bottom.z) > AutoMovieEngineFilmTolerance.RIGID ||
    AutoMovieEngineVector3.dot(insert.axis, normal) > -alignment
  )
    refuse("seat", props.seat, "the pin must travel inward toward a seat below the mouth", "align the pin slider with the fixed guide and its bottom");
  const shapes: readonly IAutoMoviePhysicalShape[] =
    reader.prop.shapes?.filter(({ id }) => insert.site.parts!.includes(id)) ?? [];
  const shape: IAutoMoviePhysicalShape | undefined = shapes.length === 1
    ? shapes[0]
    : undefined;
  if (shape?.kind !== "box")
    refuse("pin", insert.site.id, "the guide needs one rigid box collider on the pin", "bind the pin collider to its slider");
  const bound: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape);
  const withdrawn: IAutoMoviePhysicalShapeBounds.IResult = bound(frame);
  const inserted: IAutoMoviePhysicalShapeBounds.IResult = bound({
    ...frame,
    position: relative(AutoMovieEngineVector3.scale(insert.axis, insert.travel)),
  });
  if (
    withdrawn.min.y < -AutoMovieEngineFilmTolerance.RIGID ||
    Math.abs(inserted.min.y - bottom.y) > AutoMovieEngineFilmTolerance.RIGID ||
    Math.max(radialBound(withdrawn), radialBound(inserted)) >
      mouth.radius + AutoMovieEngineFilmTolerance.RIGID
  )
    refuse("pin", { withdrawn: withdrawn.min.y, seated: inserted.min.y }, "the pin must clear the mouth and reach the guide's bottom within its radius", "adjust the pin dimensions, start or stroke");
}

function radialBound({ min, max }: IAutoMoviePhysicalShapeBounds.IResult): number {
  return Math.hypot(
    Math.max(Math.abs(min.x), Math.abs(max.x)),
    Math.max(Math.abs(min.z), Math.abs(max.z)),
  );
}

function refuse(axis: string, value: unknown, reason: string, fix: string): never {
  return fastenAffordance(axis, value, reason, fix);
}
