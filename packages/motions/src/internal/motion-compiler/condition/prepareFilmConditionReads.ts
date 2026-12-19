import {
  AutoMovieCoreMotionFrame,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaybackAttachment,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPose,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionHumanAuditShapes } from "../../collider-audit/prepareMotionHumanAuditShapes";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";

/** What a finished film gives a condition to read. */
export interface IFilmConditionSources {
  /** The film's last second. */
  readonly end: number;

  /** A declared instant's film second. */
  readonly time: (
    at: AutoMovieMotionHumanScheduledInstant,
  ) => IAutoMovieResult<number, IAutoMovieMotionError, null>;

  /** A performer's displayed bones at film seconds. */
  readonly bones: (subject: string) => (t: number) => IAutoMovieResolvedBones;

  /** A prop's world frame at film seconds. */
  readonly prop: (subject: string) => (t: number) => IAutoMovieRigidTransform;

  /** The intervals in which a bone carries a prop. */
  readonly propAttachments: (
    subject: string,
  ) => readonly IAutoMovieMotionHumanPlaybackAttachment[];

  /** The declared props. */
  readonly props: readonly IAutoMovieMotionHumanProp[];

  /** The performers: each one's body and placed reader. */
  readonly people: readonly IFilmConditionPerson[];

  /** The planned entities. */
  readonly entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[];
}

/** A performer as a condition reads them. */
export interface IFilmConditionPerson {
  /** The body, whose colliders the film places. */
  readonly body: IAutoMovieMotionHumanBody;

  /** The placed reader. */
  readonly reader: IAutoMovieMotionEntityReader;
}

/**
 * Prepare the reads of a finished film for `judgeMotionCondition`, every one
 * at film seconds.
 *
 * A subject is a performer or a planned entity. A target is one an entity
 * reader resolves (`IAutoMovieMotionFrameTarget.IEntity`), through the
 * engine's `AutoMovieCoreMotionFrame.prepareTransform` over the film's
 * readers; every leaf names its entity, since a condition has no acting one.
 * An extent is the corners of each collider shape's box on the frame that
 * carries it: a performer's collider segments on the displayed bones, with the
 * shapes of every prop a bone of theirs carries then, and an entity's link
 * bodies on its links.
 *
 * @param film The finished film.
 * @param step Seconds between two readings.
 * @returns The reads.
 */
export function prepareFilmConditionReads(
  film: IFilmConditionSources,
  step: number,
): IMotionConditionReads {
  const people: Map<string, IFilmConditionPerson> = new Map(
    film.people.map((person: IFilmConditionPerson): [string, IFilmConditionPerson] => [person.reader.entity, person]),
  );
  const entities: Map<string, IAutoMovieMotionHumanPerformanceState.IPlannedEntity> = new Map(
    film.entities.map((planned): [string, IAutoMovieMotionHumanPerformanceState.IPlannedEntity] => [planned.entity.id, planned]),
  );
  const reader = (entity: string): IAutoMovieMotionEntityReader =>
    people.get(entity)?.reader ?? entities.get(entity)!.reader!;
  const scope: AutoMovieCoreMotionFrame.IScope<unknown> = {
    actor: "",
    reader: (entity: string) => reader(entity) as AutoMovieCoreMotionFrame.IReader<unknown>,
  };
  const missing = (subject: string, path: string): MovementResult<never> =>
    refuseMovement(
      {
        kind: "type",
        path,
        value: subject,
        expected: "a performer or a planned entity of the film",
        feasible: { kind: "alternatives", values: [...people.keys(), ...entities.keys()] },
        reason: `The film holds no performer or planned entity named ${subject}.`,
        fix: "Name a performer or an entity the performance plans.",
      },
      null,
    ) as MovementResult<never>;
  return {
    step,
    instant: (at): MovementResult<number> =>
      typeof at === "number" ? { success: true, value: at } : film.time(at),
    frame: (target, path) => {
      const admitted: readonly MovementError[] = admitEntityTarget(target, path, (entity) =>
        people.has(entity) || entities.get(entity)?.reader !== undefined,
      );
      if (admitted.length !== 0) return { success: false, value: null, errors: admitted };
      const at: (t: number) => IAutoMovieRigidTransform = AutoMovieCoreMotionFrame.prepareTransform(
        scope,
        target as IAutoMovieMotionFrameTarget.IEntity,
      )(target as IAutoMovieMotionFrameTarget.IEntity);
      return { success: true, value: (t: number): IAutoMovieRigidTransform => at(t) };
    },
    body: (subject, path) => {
      const person: IFilmConditionPerson | undefined = people.get(subject);
      if (person !== undefined)
        return {
          success: true,
          value: {
            end: film.end,
            pose: (t: number): IAutoMovieMotionPose => ({ root: person.reader.root(t), links: {}, travels: {} }),
          },
        };
      const plan = entities.get(subject)?.plan;
      return plan === undefined
        ? missing(subject, path)
        : { success: true, value: { end: plan.end, entity: plan.entity, pose: (t: number) => plan.pose(t) } };
    },
    extent: (subject, path) => {
      const person: IFilmConditionPerson | undefined = people.get(subject);
      if (person !== undefined) {
        const bones: (t: number) => IAutoMovieResolvedBones = film.bones(subject);
        const placed = prepareHumanCollidersPlaced(
          person.body,
          person.body.colliders.segments.map(({ bone }: IAutoMovieMotionHumanColliders.ISegment) => bone) as Parameters<
            typeof prepareHumanCollidersPlaced
          >[1],
          (segment: IAutoMovieMotionHumanColliders.ISegment): Float64Array =>
            prepareMotionHumanAuditShapes(segment.shapes).bounds,
        );
        const carried: readonly ICarried[] = film.props.flatMap((prop: IAutoMovieMotionHumanProp): ICarried[] => {
          const spans = film.propAttachments(prop.subject).filter(
            (span: IAutoMovieMotionHumanPlaybackAttachment): boolean => span.subject === subject,
          );
          return spans.length === 0 || prop.shapes === undefined || prop.shapes.length === 0
            ? []
            : [{ spans, frame: film.prop(prop.subject), bounds: boxes(prop.shapes) }];
        });
        return {
          success: true,
          value: (t: number): readonly IAutoMovieVector3[] => [
            ...placed(bones(t)).flatMap(({ pose, prepared }) => corners(pose, prepared)),
            ...carried.flatMap(({ spans, frame, bounds }: ICarried) =>
              spans.some(({ start, end }) => start <= t && t <= end) ? corners(frame(t), bounds) : [],
            ),
          ],
        };
      }
      const planned = entities.get(subject);
      if (planned?.reader === undefined || planned.plan === undefined) return missing(subject, path);
      const entityReader: IAutoMovieMotionEntityReader = planned.reader;
      const links: readonly { link: (t: number) => IAutoMovieRigidTransform; bounds: Float64Array }[] =
        planned.plan.entity.bodies
          .filter(({ shapes }) => shapes.length !== 0)
          .map(({ link, shapes }) => ({ link: entityReader.link(link), bounds: boxes(shapes) }));
      return {
        success: true,
        value: (t: number): readonly IAutoMovieVector3[] =>
          links.flatMap(({ link, bounds }) => corners(link(t), bounds)),
      };
    },
  };
}

/** A prop a performer's bone carries in some spans. */
interface ICarried {
  readonly spans: readonly IAutoMovieMotionHumanPlaybackAttachment[];
  readonly frame: (t: number) => IAutoMovieRigidTransform;
  readonly bounds: Float64Array;
}

/** Each shape's box in its frame, six numbers a shape. */
function boxes(shapes: readonly IAutoMoviePhysicalShape[]): Float64Array {
  return prepareMotionHumanAuditShapes(shapes).bounds;
}

/** The world corners of every box on a frame. */
function corners(frame: IAutoMovieRigidTransform, bounds: Float64Array): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(frame);
  for (let at: number = 0; at + 6 <= bounds.length; at += 6)
    for (let k: number = 0; k < 8; ++k)
      points.push(place({
        x: bounds[at + (k & 1 ? 3 : 0)]!,
        y: bounds[at + 1 + (k & 2 ? 3 : 0)]!,
        z: bounds[at + 2 + (k & 4 ? 3 : 0)]!,
      }));
  return points;
}

/**
 * The findings that keep a target from an entity reader: a kind or a patch
 * centre only an action's owner resolves, a leaf without its entity, or an
 * entity the film does not hold. None when the target is one the engine's reader takes.
 */
function admitEntityTarget(
  target: IAutoMovieMotionFrameTarget,
  path: string,
  holds: (entity: string) => boolean,
): MovementError[] {
  const refuse = (at: string, value: unknown, reason: string, fix: string): MovementError[] =>
    refuseMovement({ kind: "type", path: at, value, expected: "a target an entity reader resolves", reason, fix }, null)
      .errors as MovementError[];
  const leaf = (entity: string | undefined): MovementError[] =>
    entity === undefined
      ? refuse(`${path}.entity`, entity, "A condition has no acting entity, so a leaf must name its own.", "Name the entity.")
      : holds(entity)
        ? []
        : refuse(`${path}.entity`, entity, `The film holds no performer or planned entity named ${entity}.`, "Name a performer or an entity the performance plans.");
  switch (target.type) {
    case "world":
      return [];
    case "root":
    case "site":
    case "link":
      return leaf(target.entity);
    case "segment":
      return target.face === "down"
        ? refuse(`${path}.face`, target.face, "A segment's lower face depends on the pose an operation is entered in.", "Read a front, back, left or right face.")
        : leaf(target.entity);
    case "offset":
      return admitEntityTarget(target.of, `${path}.of`, holds);
    case "mirror":
      return [
        ...admitEntityTarget(target.of, `${path}.of`, holds),
        ...admitEntityTarget(target.plane, `${path}.plane`, holds),
      ];
    case "turn":
      return [
        ...admitEntityTarget(target.of, `${path}.of`, holds),
        ...admitEntityTarget(target.from, `${path}.from`, holds),
        ...admitEntityTarget(target.to, `${path}.to`, holds),
      ];
    case "surfacePatch":
      return [
        ...("kind" in target.of
          ? refuse(
              `${path}.of`,
              target.of.kind,
              "A point, shadow or person centre is resolved by an action's owner, which a finished film has not.",
              "Centre the patch on the world, a root, a site, a link or a segment, or an offset, patch, mirror or turn of these.",
            )
          : admitEntityTarget(target.of, `${path}.of`, holds)),
        ...(target.placement.type === "offset"
          ? []
          : target.placement.type === "nearest"
            ? admitEntityTarget(target.placement.toward, `${path}.placement.toward`, holds)
            : refuse(`${path}.placement`, target.placement.type, "A share of a depth depends on the pose an operation is entered in.", "Place the patch by an offset or the nearest point.")),
      ];
    default:
      return refuse(
        path,
        target.type,
        `A ${target.type} target is resolved by an action's owner, which a finished film has not.`,
        "Name the world, a root, a site, a link or a segment, or an offset, patch, mirror or turn of these.",
      );
  }
}
