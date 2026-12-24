import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryPhysicalShapeRay } from "../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieLinkBody,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionSlot,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPlacedEntity } from "../entity-preparation/IPlacedEntity";
import type { IPlacedFrames } from "../entity-preparation/IPlacedFrames";
import { prepareCompose } from "../entity-preparation/prepareCompose";
import { preparePlacedEntity } from "../entity-preparation/preparePlacedEntity";
import { preparePhysicalShapeSurface } from "../physical-shape/ray/preparePhysicalShapeSurface";

import type { ILinkReading } from "./ILinkReading";
import type { IPlacedPart } from "./IPlacedPart";
import type { ISegmentEnds } from "./ISegmentEnds";
import type { ISegmentFace } from "./ISegmentFace";
import { prepareReadSegmentFace } from "./prepareReadSegmentFace";

const add = AutoMovieGeometryVector3.add;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareEntityReader<Link extends string>(
  plan: IAutoMovieMotionEntityPlan<Link>,
): IAutoMovieMotionEntityReader {
  const placed: IPlacedEntity<Link, string> = preparePlacedEntity(plan.entity);
  const boneByName: ReadonlyMap<Link, IAutoMovieArticulatedRig.IBone<Link>> =
    new Map(
      plan.entity.rig.bones.map(
        (
          bone: IAutoMovieArticulatedRig.IBone<Link>,
        ): [Link, IAutoMovieArticulatedRig.IBone<Link>] => [bone.bone, bone],
      ),
    );
  const fixedFromRoot: readonly (
    | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
    | undefined
  )[] = (() => {
    if (plan.root === undefined) return [];
    const fixedLinks: Link[] = [];
    const isFixed: boolean[] = placed.links.map((link: Link): boolean => {
      let cursor: Link | null = link;
      while (cursor !== null) {
        const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined =
          boneByName.get(cursor);
        if (bone === undefined || bone.joint.type !== "fixed") return false;
        cursor = bone.parent;
      }
      fixedLinks.push(link);
      return true;
    });
    if (fixedLinks.length === 0) return [];
    const restFrames: readonly (IAutoMovieRigidTransform | undefined)[] =
      placed.demand(fixedLinks)({
        root: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        links: {},
        travels: {},
      });
    return isFixed.map(
      (
        fixed: boolean,
        at: number,
      ):
        | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
        | undefined => (fixed ? prepareCompose(restFrames[at]!) : undefined),
    );
  })();
  const readRoot: (t: number) => IAutoMovieRigidTransform =
    plan.root ?? ((t: number): IAutoMovieRigidTransform => plan.pose(t).root);
  const links: readonly ILinkReading[] = placed.links.map(
    (bone: Link, at: number): ILinkReading => {
      const children: readonly number[] = placed.children[at]!;
      // Only a link with one child has a segment, whose sides are read. The reader
      // answers from the shapes as they are now, whatever the caller changes later.
      const shapes: readonly IAutoMoviePhysicalShape[] =
        children.length === 1
          ? plan.entity.bodies
              .filter(
                (own: IAutoMovieLinkBody<Link>): boolean => own.link === bone,
              )
              .flatMap(
                (own: IAutoMovieLinkBody<Link>): IAutoMoviePhysicalShape[] =>
                  structuredClone(own.shapes),
              )
          : [];
      let surface: AutoMovieGeometryPhysicalShapeRay.ISurface | undefined;
      return {
        children,
        surface: () => (surface ??= preparePhysicalShapeSurface(shapes)),
      };
    },
  );
  return {
    entity: plan.entity.id,
    root: readRoot,
    link: (link: string): ((t: number) => IAutoMovieRigidTransform) => {
      const at: number = placed.places.get(link as Link) ?? -1;
      if (at < 0)
        throw new RangeError(`Entity ${plan.entity.id} has no link ${link}`);
      const direct:
        | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
        | undefined = fixedFromRoot[at];
      if (direct !== undefined)
        return (t: number): IAutoMovieRigidTransform => direct(readRoot(t));
      const demand: IPlacedFrames<Link> = placed.demand([link as Link]);
      return (t: number): IAutoMovieRigidTransform =>
        demand(plan.pose(t))[at]!;
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const found: IPlacedPart<string> | undefined = placed.sites.find(
        (own: IPlacedPart<string>): boolean => own.id === site,
      );
      if (found === undefined)
        throw new RangeError(`Entity ${plan.entity.id} has no site ${site}`);
      const direct:
        | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
        | undefined = fixedFromRoot[found.at];
      if (direct !== undefined)
        return (t: number): IAutoMovieRigidTransform =>
          found.compose(direct(readRoot(t)));
      const demand: IPlacedFrames<Link> = placed.demand([
        placed.links[found.at]!,
      ]);
      return (t: number): IAutoMovieRigidTransform =>
        found.compose(demand(plan.pose(t))[found.at]!);
    },
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTargetSegment.Face | undefined,
    ): ((t: number) => IAutoMovieRigidTransform) => {
      const at: number = placed.places.get(link as Link) ?? -1;
      const reading: ILinkReading | undefined = links[at];
      const children: readonly number[] = reading?.children ?? [];
      if (reading === undefined || children.length !== 1)
        throw new RangeError(
          `Entity ${plan.entity.id}'s link ${link} has ${children.length} children, not one to run toward`,
        );
      const child: number = children[0]!;
      const directAt:
        | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
        | undefined = fixedFromRoot[at];
      const directChild:
        | ((root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
        | undefined = fixedFromRoot[child];
      const demand: IPlacedFrames<Link> | undefined =
        directAt !== undefined && directChild !== undefined
          ? undefined
          : placed.demand([link as Link, placed.links[child]!]);
      function ends(t: number): ISegmentEnds {
        if (directAt !== undefined && directChild !== undefined) {
          const root: IAutoMovieRigidTransform = readRoot(t);
          const from: IAutoMovieRigidTransform = directAt(root);
          return {
            from,
            axis: subtract(directChild(root).position, from.position),
          };
        }
        const world: readonly (IAutoMovieRigidTransform | undefined)[] =
          demand!(plan.pose(t));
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
      const body: AutoMovieGeometryPhysicalShapeRay.ISurface = reading.surface();
      const refusal: string =
        `Entity ${plan.entity.id} reads no ${face} collider surface on ${link} at ${share}` +
        body.without
          .map(({ shape, reason }): string => `; ${shape} was not read: ${reason}`)
          .join("");
      const surfaceOf: ISegmentFace = prepareReadSegmentFace(body, share, face);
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
