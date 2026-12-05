import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanFlightBounceSpan as IPrepareHumanFlightBounceHumanFlightBounceSpan } from "./prepare-human-flight-bounce/IHumanFlightBounceSpan";
import { prepare as prepareHumanFlightBouncePrepare } from "./prepare-human-flight-bounce/prepare";

/** Prepare the root and its independently movable animation bed together. */
export function prepareHumanFlightBouncePart<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IBounce<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, bed }: IAutoMovieMotionHumanFlight.IBounce<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if ((bed.type !== "root" && bed.type !== "site") || bed.entity === undefined)
    throw bedRefusal("the bed must name an independent prop root or site");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(bed.entity);
  if (
    reader.prop.fixed === true ||
    reader.prop.soft !== undefined ||
    reader.prop.motion !== undefined ||
    reader.prop.held !== undefined ||
    reader.prop.mounted !== undefined ||
    reader.prop.worn !== undefined
  ) throw bedRefusal("the bed must have a movable rigid frame");
  const frame: IAutoMovieRigidTransform = reader.frame(context.offset + start);
  const surface: IAutoMovieRigidTransform = bed.type === "root"
    ? frame
    : AutoMovieMotionHumanFrame.prepareAt(context, { target: bed })(start);
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    surface.rotation,
    { x: 0, y: 1, z: 0 },
  );
  if (up.y < Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180))
    throw bedRefusal("the bed must face upward and be level at rest");
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const feet = ["leftFoot", "rightFoot"] as const;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, feet)(
    prepareAssembleHumanPosture(body)(entry).pose,
  );
  for (const side of feet) {
    const index: number = AutoMovieEngineBoneIndex[side];
    const height: number = bones[index]!.worldPosition.y - body.rest[index]!.y;
    if (Math.abs(height - surface.position.y) > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "bed",
        value: height,
        reason: "both displayed feet must begin at the bed's rest height",
        fix: "stage the performer standing on the bed at start",
      });
  }

  const spans: IPrepareHumanFlightBounceHumanFlightBounceSpan[] = [];
  const timing: IAutoMovieMotionHumanFlight.IBounced = prepareHumanFlightBouncePrepare(
    body.massModel.mass,
    props,
    (span): void => {
      spans.push(span);
    },
  );
  const shortest: number = start + timing.duration;
  if (end + 16 * Number.EPSILON * Math.max(1, end) < shortest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      feasible: { kind: "range", minimum: shortest, maximum: null, unit: "s" },
      reason: "the window ends before the final bed contact settles",
      fix: "end the window at or after the duration from bounced",
    });

  const times: number[] = [start];
  const root: number[] = [];
  const prop: number[] = [];
  for (const span of spans) {
    const duration: number = span.end - span.start;
    const step: number = duration / span.divisions;
    let value: number = span.at(0);
    let rate: number = span.rate(0);
    for (let i: number = 1; i <= span.divisions; ++i) {
      const relative: number = i === span.divisions ? duration : i * step;
      const time: number = Math.min(end, start + span.start + relative);
      const width: number = AutoMovieMotionHumanRefusal.Bound.above(
        "bed contact span",
        time - times[times.length - 1]!,
        0,
        "s",
      );
      const next: number = span.at(relative);
      const speed: number = span.rate(relative);
      const slope: number = (next - value) / width;
      const quadratic: number = (3 * slope - 2 * rate - speed) / width;
      const cubic: number = (rate + speed - 2 * slope) / width ** 2;
      write(root, entry.root, value, rate, quadratic, cubic);
      if (span.contact)
        write(prop, frame.position, value, rate, quadratic, cubic);
      else write(prop, frame.position);
      times.push(time);
      value = next;
      rate = speed;
    }
  }
  if (times[times.length - 1]! < end) {
    times.push(end);
    write(root, entry.root);
    write(prop, frame.position);
  }
  const position = (coefficients: readonly number[]): IAutoMovieMotionHumanPreparedCurve =>
    ({ times, width: 3, degree: 3, coefficients });
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: bed.entity,
    ...(bed.type === "site" ? { point: bed.site } : {}),
  };
  for (let i: number = 0; i <= timing.takeoffs.length; ++i)
    for (const part of feet) contacts.push({
      part,
      kind: "plant",
      support,
      start: (start + (i === 0 ? 0 : timing.touchdowns[i - 1]!)) / phases.end,
      end: (i === timing.takeoffs.length ? end : start + timing.takeoffs[i]!) / phases.end,
    });
  return prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end,
        position: position(root),
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [
            { time: start, type: "stop", value: humanPostureHeading(entry) },
          ],
        }),
      },
      {
        type: "prop",
        prop: bed.entity,
        start,
        end,
        position: position(prop),
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [{ time: start, type: "stop", value: frame.rotation }],
        }),
      },
    ],
    events: timing.heights.flatMap((_, i: number) => [
      { name: `takeoff${i}`, time: start + timing.takeoffs[i]! },
      { name: `apex${i}`, time: start + timing.apexes[i]! },
      { name: `touchdown${i}`, time: start + timing.touchdowns[i]! },
    ]),
    contacts,
    ends: { kind: "standing" },
    flights: timing.heights.length,
  });
}

function write(
  coefficients: number[],
  origin: IAutoMovieVector3,
  value: number = 0,
  rate: number = 0,
  quadratic: number = 0,
  cubic: number = 0,
): void {
  coefficients.push(
    origin.x,
    0,
    0,
    0,
    origin.y + value,
    rate,
    quadratic,
    cubic,
    origin.z,
    0,
    0,
    0,
  );
}

function bedRefusal(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "bed",
    value: null,
    reason,
    fix: "name a separately placed movable rigid bed",
  });
}
