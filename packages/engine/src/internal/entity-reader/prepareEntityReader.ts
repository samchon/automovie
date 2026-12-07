import type {
  IAutoMovieLinkBody,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionSlot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPlacedEntity } from "../entity-preparation/IPlacedEntity";
import type { IPlacedFrames } from "../entity-preparation/IPlacedFrames";
import { preparePlacedEntity } from "../entity-preparation/preparePlacedEntity";
import { add } from "../vectors/vector3/add";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ILinkReading } from "./ILinkReading";
import type { IPlacedPart } from "./IPlacedPart";
import type { ISegmentEnds } from "./ISegmentEnds";
import type { ISegmentFace } from "./ISegmentFace";
import { prepareReadSegmentFace } from "./prepareReadSegmentFace";
import { prepareSegmentColliders } from "./prepareSegmentColliders";

export function prepareEntityReader<Link extends string>(
  plan: IAutoMovieMotionEntityPlan<Link>,
): IAutoMovieMotionEntityReader {
  const placed: IPlacedEntity<Link, string> = preparePlacedEntity(plan.entity);
  const frames: IPlacedFrames<Link> = placed.demand();
  const links: readonly ILinkReading[] = placed.links.map(
    (bone: Link, at: number): ILinkReading => {
      const children: readonly number[] = placed.children[at]!;
      const body: IAutoMovieLinkBody<Link> | undefined =
        children.length === 1
          ? plan.entity.bodies.find(
              (own: IAutoMovieLinkBody<Link>): boolean => own.link === bone,
            )
          : undefined;
      return {
        children,
        colliders:
          body === undefined
            ? undefined
            : prepareSegmentColliders(body.shapes),
      };
    },
  );
  return {
    entity: plan.entity.id,
    root: (t: number): IAutoMovieRigidTransform => plan.pose(t).root,
    link: (link: string): ((t: number) => IAutoMovieRigidTransform) => {
      const at: number = placed.places.get(link as Link) ?? -1;
      if (at < 0)
        throw new RangeError(`Entity ${plan.entity.id} has no link ${link}`);
      return (t: number): IAutoMovieRigidTransform =>
        frames(plan.pose(t))[at]!;
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const found: IPlacedPart<string> | undefined = placed.sites.find(
        (own: IPlacedPart<string>): boolean => own.id === site,
      );
      if (found === undefined)
        throw new RangeError(`Entity ${plan.entity.id} has no site ${site}`);
      return (t: number): IAutoMovieRigidTransform =>
        found.compose(frames(plan.pose(t))[found.at]!);
    },
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTargetSegment["face"],
    ): ((t: number) => IAutoMovieRigidTransform) => {
      const at: number = placed.places.get(link as Link) ?? -1;
      const reading: ILinkReading | undefined = links[at];
      const children: readonly number[] = reading?.children ?? [];
      if (reading === undefined || children.length !== 1)
        throw new RangeError(
          `Entity ${plan.entity.id}'s link ${link} has ${children.length} children, not one to run toward`,
        );
      const child: number = children[0]!;
      function ends(t: number): ISegmentEnds {
        const world: readonly (IAutoMovieRigidTransform | undefined)[] =
          frames(plan.pose(t));
        const from: IAutoMovieRigidTransform = world[at]!;
        return {
          from,
          axis: subtract(
            world[child]!.position,
            from.position,
          ),
        };
      }
      if (face === undefined)
        return (t: number): IAutoMovieRigidTransform => {
          const { from, axis }: ISegmentEnds = ends(t);
          return {
            position: add(
              from.position,
              scale(axis, share),
            ),
            rotation: from.rotation,
          };
        };
      const refusal: string =
        `Entity ${plan.entity.id} reads no ${face} collider surface on ${link} at ${share}`;
      if (reading.colliders === undefined)
        return (): never => {
          throw new RangeError(refusal);
        };
      const surfaceOf: ISegmentFace = prepareReadSegmentFace(
        reading.colliders,
        share,
        face,
      );
      return (t: number): IAutoMovieRigidTransform => {
        const { from, axis }: ISegmentEnds = ends(t);
        const surface: IAutoMovieRigidTransform | undefined = surfaceOf(
          from,
          axis,
        );
        if (surface === undefined) throw new RangeError(refusal);
        return surface;
      };
    },
    rate: (
      target: IAutoMovieMotionEntityReader.ITarget,
    ): ((t: number) => IAutoMovieMotionFrameSample | null) =>
      target.type === "root"
        ? (t: number): IAutoMovieMotionFrameSample | null => plan.rate(t)
        : (): null => null,
    cycle: (name: string): IAutoMovieMotionCycle | undefined =>
      plan.cycles.find(
        (cycle: IAutoMovieMotionCycle): boolean => cycle.name === name,
      ),
    instant: (name: string): number | undefined =>
      plan.instants.find(
        (candidate: IAutoMovieMotionEntityPlan.IInstant): boolean =>
          candidate.name === name,
      )?.time,
    claims: (): readonly IAutoMovieMotionSlot.IClaim[] => [],
    restsThrough: (t: number): boolean => t <= plan.start,
  };
}
