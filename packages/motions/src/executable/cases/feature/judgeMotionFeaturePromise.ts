import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
  IAutoMovieMotionError,
} from "@automovie/interface";

import { formatHumanRefusal } from "../../../internal/human-refusal-diagnostics/formatHumanRefusal";
import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { listMotionFeatureTimes } from "./listMotionFeatureTimes";
import type { MotionFeaturePlace } from "./MotionFeaturePlace";
import { prepareMotionFeaturePoint } from "./prepareMotionFeaturePoint";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/**
 * Judge one promise on the displayed film.
 *
 * Everything is read from what the film shows or from the contacts it places. A
 * promise whose event, person or site the film lacks fails and says so.
 *
 * @param film The played film.
 * @param promise The promise; a refusal is judged before there is a film.
 * @returns The verdict, with the worst reading and its second.
 */
export function judgeMotionFeaturePromise(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>,
): IMotionCaptureCase.IVerdict {
  switch (promise.type) {
    case "order":
      return judgeOrder(film, promise);
    case "last":
      return judgeLast(film, promise);
    case "meet":
      return judgeMeet(film, promise);
    case "travel":
      return judgeTravel(film, promise);
    case "aim":
      return judgeAim(film, promise);
    case "apart": {
      const name: string = `apart ${JSON.stringify([promise.a, promise.b])}`;
      const gap: (t: number) => number | string = prepareGap(film, promise);
      return judgeRange(name, "m", promise, listMotionFeatureTimes(film, promise.during), gap);
    }
    case "bend": {
      const subject: string = promise.subject ?? film.performers[0]!.subject;
      const axis: 0 | 1 | 2 =
        promise.axis === "flexion" ? 0 : promise.axis === "abduction" ? 1 : 2;
      const label: string = `${subject} ${promise.bone} ${promise.axis}`;
      const since: number | string | undefined =
        promise.since === undefined
          ? undefined
          : readMotionFeatureInstant(film, promise.since);
      if (typeof since === "string")
        return { name: label, passed: false, detail: since };
      const base: number =
        since === undefined
          ? 0
          : FamilyCaseKit.angle(film, subject, since, promise.bone, axis);
      return judgeRange(
        since === undefined ? label : `${label} since ${show(promise.since!)}`,
        "deg",
        promise,
        listMotionFeatureTimes(film, promise.during),
        (t: number): number =>
          FamilyCaseKit.angle(film, subject, t, promise.bone, axis) - base,
      );
    }
    case "height":
      return judgeHeight(film, promise);
    case "contact":
      return judgeContact(film, promise);
    case "end": {
      const subject: string = promise.subject ?? film.performers[0]!.subject;
      const last: IAutoMovieMotionHumanSegment | undefined =
        film.segments(subject).at(-1);
      // An action that never moves its support states no end: the body ends
      // on the base it was entered on.
      const base: string =
        last === undefined
          ? "no action"
          : (last.motion.ends?.kind ?? last.context.entry.base.kind);
      return {
        name: `${subject} ends ${promise.base}`,
        passed: base === promise.base,
        detail: base,
      };
    }
  }
}

function judgeOrder(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.IOrder,
): IMotionCaptureCase.IVerdict {
  const name: string = `order ${promise.instants.map(show).join(", ")}`;
  const times: number[] = [];
  for (const instant of promise.instants) {
    const time: number | string = readMotionFeatureInstant(film, instant);
    if (typeof time === "string") return { name, passed: false, detail: time };
    times.push(time);
  }
  return {
    name,
    passed:
      times.length > 1 &&
      times.every((time: number, i: number): boolean => i === 0 || times[i - 1]! <= time),
    detail: `${times.map((time: number): string => time.toFixed(3)).join(", ")} s`,
  };
}

function judgeLast(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.ILast,
): IMotionCaptureCase.IVerdict {
  const name: string = `seconds from ${show(promise.from)} to ${show(promise.to)}`;
  const from: number | string = readMotionFeatureInstant(film, promise.from);
  const to: number | string = readMotionFeatureInstant(film, promise.to);
  if (typeof from === "string") return { name, passed: false, detail: from };
  if (typeof to === "string") return { name, passed: false, detail: to };
  return judgeRange(name, "s", promise, [to], (): number => to - from);
}

function judgeMeet(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.IMeet,
): IMotionCaptureCase.IVerdict {
  const name: string = `meet ${JSON.stringify([promise.a, promise.b])}`;
  const times: readonly number[] | string = listMotionFeatureTimes(
    film,
    promise.during,
  );
  const near: IMotionCaptureCase.IVerdict = judgeRange(
    name,
    "m",
    { maximum: promise.within ?? AutoMovieCoreFilmTolerance.SITE },
    times,
    prepareGap(film, promise),
  );
  if (promise.flat !== true || !near.passed) return near;
  const a: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.a,
  );
  const b: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.b,
  );
  return judgeRange(
    `${name} flat`,
    "deg",
    { maximum: AutoMovieCoreFilmTolerance.SITE_ATTITUDE },
    times,
    (t: number): number | string => {
      const one: MotionFeaturePlace = a(t);
      const two: MotionFeaturePlace = b(t);
      if (typeof one === "string") return one;
      if (typeof two === "string") return two;
      if (one.normal === undefined || two.normal === undefined)
        return "a point without a surface lies flat on nothing";
      return (
        (AutoMovieGeometryVector3.angleBetween(
          one.normal,
          AutoMovieGeometryVector3.scale(two.normal, -1),
        ) *
          180) /
        Math.PI
      );
    },
  );
}

function judgeTravel(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.ITravel,
): IMotionCaptureCase.IVerdict {
  const name: string = `travel ${JSON.stringify(promise.point)} from ${show(promise.from)} to ${show(promise.to)}`;
  const from: number | string = readMotionFeatureInstant(film, promise.from);
  const to: number | string = readMotionFeatureInstant(film, promise.to);
  if (typeof from === "string") return { name, passed: false, detail: from };
  if (typeof to === "string") return { name, passed: false, detail: to };
  const read: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.point,
  );
  const start: MotionFeaturePlace = read(from);
  const end: MotionFeaturePlace = read(to);
  if (typeof start === "string") return { name, passed: false, detail: start };
  if (typeof end === "string") return { name, passed: false, detail: end };
  const measure: "distance" | "floor" | "height" = promise.measure ?? "distance";
  return judgeRange(name, "m", promise, [to], (): number =>
    measure === "height"
      ? end.point.y - start.point.y
      : measure === "floor"
        ? AutoMovieGeometryVector3.horizontalDistance(start.point, end.point)
        : AutoMovieGeometryVector3.distance(start.point, end.point),
  );
}

function judgeAim(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.IAim,
): IMotionCaptureCase.IVerdict {
  const person: IAutoMovieMotionHumanPerformer | undefined = find(
    film,
    promise.subject,
  );
  const name: string = `${promise.subject ?? person?.subject} ${promise.bone} faces ${JSON.stringify(promise.at)}`;
  if (person === undefined)
    return { name, passed: false, detail: `nobody is named "${promise.subject}"` };
  const bones: ReturnType<typeof film.bones> = film.bones(person.subject);
  const joint: number = AutoMovieGeometryBoneIndex[promise.bone];
  const target: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.at,
  );
  return judgeRange(
    name,
    "deg",
    promise,
    listMotionFeatureTimes(film, promise.during),
    (t: number): number | string => {
      const bone: ReturnType<typeof bones>[number] = bones(t)[joint];
      if (bone === undefined) return `the body has no bone "${promise.bone}"`;
      const place: MotionFeaturePlace = target(t);
      if (typeof place === "string") return place;
      const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        bone.worldRotation,
        { x: 0, y: 0, z: 1 },
      );
      return (
        (AutoMovieGeometryVector3.angleBetween(
          forward,
          AutoMovieGeometryVector3.subtract(place.point, bone.worldPosition),
        ) *
          180) /
        Math.PI
      );
    },
  );
}

function judgeHeight(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.IHeight,
): IMotionCaptureCase.IVerdict {
  const person: IAutoMovieMotionHumanPerformer | undefined = find(
    film,
    promise.subject,
  );
  const name: string = `${promise.subject ?? person?.subject} height of ${promise.bones.join(", ")}`;
  if (person === undefined)
    return { name, passed: false, detail: `nobody is named "${promise.subject}"` };
  const bones: ReadonlySet<string> = new Set<AutoMovieHumanoidBone>(
    promise.bones,
  );
  return judgeRange(
    name,
    "m",
    promise,
    listMotionFeatureTimes(film, promise.during),
    FamilyCaseKit.prepareLowest(film, person.body, person.subject, (bone) =>
      bones.has(bone),
    ),
    true,
  );
}

function judgeContact(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: IMotionFeaturePromise.IContact,
): IMotionCaptureCase.IVerdict {
  const subject: string = promise.subject ?? film.performers[0]!.subject;
  const name: string = `${subject} ${promise.part} ${promise.kind ?? "contact"}${
    promise.with === undefined ? "" : ` on ${promise.with}`
  } ${promise.open ? "open" : "absent"}`;
  const times: readonly number[] | string = listMotionFeatureTimes(
    film,
    promise.during,
  );
  if (typeof times === "string") return { name, passed: false, detail: times };
  const reader: IAutoMovieResult<
    IAutoMovieMotionHumanPerformance.IDisplayReader,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPerformance.IDisplayReader | null
  > = film.frame({ people: [{ subject, contacts: true }] });
  if (!reader.success)
    return {
      name,
      passed: false,
      detail: formatHumanRefusal(reader.errors[0]!),
    };
  const windows: readonly IAutoMovieMotionHumanPerformance.IPlacedContact[] =
    reader.value.contacts.filter(
      ({ subject: who, contact }): boolean =>
        who === subject &&
        contact.part === promise.part &&
        (promise.kind === undefined || contact.kind === promise.kind) &&
        (promise.with === undefined || bearsOn(contact, promise.with)),
    );
  // A closed window covers an instant at either of its ends.
  const wrong: number | undefined = times.find(
    (t: number): boolean =>
      windows.some(({ start, end }): boolean => start <= t && t <= end) !==
      promise.open,
  );
  return {
    name,
    passed: wrong === undefined,
    detail:
      wrong === undefined
        ? `at ${times.length} readings`
        : `${promise.open ? "absent" : "open"} at ${wrong.toFixed(3)} s`,
  };
}

/** Whether a contact's support is this prop or person. */
function bearsOn(
  contact: IAutoMovieMotionHumanPreparedContact,
  subject: string,
): boolean {
  return (
    contact.support.kind !== "ground" && contact.support.subject === subject
  );
}

/** The metres between a promise's two points at a film second. */
function prepareGap(
  film: IAutoMovieMotionHumanPerformance.IView,
  promise: Pick<IMotionFeaturePromise.IMeet, "a" | "b" | "on">,
): (t: number) => number | string {
  const a: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.a,
  );
  const b: (t: number) => MotionFeaturePlace = prepareMotionFeaturePoint(
    film,
    promise.b,
  );
  return (t: number): number | string => {
    const one: MotionFeaturePlace = a(t);
    const two: MotionFeaturePlace = b(t);
    if (typeof one === "string") return one;
    if (typeof two === "string") return two;
    return promise.on === "floor"
      ? AutoMovieGeometryVector3.horizontalDistance(one.point, two.point)
      : AutoMovieGeometryVector3.distance(one.point, two.point);
  };
}

/** Judge every reading against its range and show the one farthest out of it. */
function judgeRange(
  name: string,
  unit: "deg" | "m" | "s",
  range: IMotionFeaturePromise.IRange,
  times: readonly number[] | string,
  read: (t: number) => number | string,
  above: boolean = false,
): IMotionCaptureCase.IVerdict {
  if (typeof times === "string") return { name, passed: false, detail: times };
  const { minimum, maximum }: IMotionFeaturePromise.IRange = range;
  if (minimum === undefined && maximum === undefined)
    return { name, passed: false, detail: "the promise states no bound" };
  let passed: boolean = true;
  let worst: { value: number; time: number; past: number } | undefined;
  for (const time of times) {
    const value: number | string = read(time);
    if (typeof value === "string") return { name, passed: false, detail: value };
    const past: number = Math.max(
      minimum === undefined ? -Infinity : minimum - value,
      maximum === undefined ? -Infinity : value - maximum,
    );
    // A reading that is no number satisfies no bound.
    if (
      !(minimum === undefined || (above ? value > minimum : value >= minimum)) ||
      !(maximum === undefined || value <= maximum)
    )
      passed = false;
    if (worst === undefined || !(past <= worst.past))
      worst = { value, time, past };
  }
  return {
    name,
    passed,
    detail: `${worst!.value.toFixed(4)} ${unit} at ${worst!.time.toFixed(3)} s (${
      minimum === undefined ? "" : `${above ? "above" : "at least"} ${minimum}`
    }${minimum !== undefined && maximum !== undefined ? ", " : ""}${
      maximum === undefined ? "" : `at most ${maximum}`
    } ${unit})`,
  };
}

function find(
  film: Pick<IAutoMovieMotionHumanPerformance.IView, "performers">,
  subject: string | undefined,
): IAutoMovieMotionHumanPerformer | undefined {
  return subject === undefined
    ? film.performers[0]
    : film.performers.find((person): boolean => person.subject === subject);
}

function show(instant: IMotionFeatureCase.Instant): string {
  return typeof instant === "string"
    ? instant
    : instant.type === "film"
      ? `film ${instant.bound}`
      : `${instant.subject}.${instant.event}`;
}
