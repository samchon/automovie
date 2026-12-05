import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GROUP_SHAPES_PER_RANGE as SHAPES_PER_RANGE } from "./HUMAN_GROUP_SHAPES_PER_RANGE";
import type { IHumanGroupEdge } from "./IHumanGroupEdge";
import type { IHumanGroupMargin } from "./IHumanGroupMargin";
import type { IHumanGroupPlacedEdge } from "./IHumanGroupPlacedEdge";
import type { IHumanGroupPose } from "./IHumanGroupPose";
import type { IHumanGroupShape } from "./IHumanGroupShape";
import type { IHumanGroupShapeRange } from "./IHumanGroupShapeRange";
import type { IHumanGroupSite } from "./IHumanGroupSite";
import { finiteHumanGroupBounds } from "./finiteHumanGroupBounds";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";

/** The least remaining allowance for all clearances and active contacts. */
export function readGroupContactMargin(
  axis: string,
  a: string,
  left: IHumanGroupPose,
  b: string,
  right: IHumanGroupPose,
  edges: readonly IHumanGroupPlacedEdge[],
  offset: IAutoMovieVector3 | undefined,
  time: number,
): IHumanGroupMargin {
  const site = AutoMovieEngineFilmTolerance.SITE;
  const skin = AutoMovieEngineFilmTolerance.SELF;
  let margin: number = Infinity;
  let facing: number = Infinity;
  const material = new Map<IHumanGroupPlacedEdge, number>();
  const shifted: (IShapeBounds | undefined)[] = [];
  const ranges: readonly IHumanGroupShapeRange[] = right.shapes.length < 2 * SHAPES_PER_RANGE
    ? []
    : right.ranges();
  const placedRanges: readonly IHumanGroupShapeRange[] = offset === undefined
    ? ranges
    : ranges.map(({ start, end, bounds }) => ({
        start,
        end,
        bounds: bounds === undefined ? undefined : finiteHumanGroupBounds(translateBounds(bounds, offset)),
      }));
  const separation: number = edges.length === 0 ? 0 : site;
  for (const x of left.shapes) {
    if (placedRanges.length === 0) readRange(x, 0, right.shapes.length);
    else for (const { start, end, bounds } of placedRanges) {
      if (bounds !== undefined) {
        const lower: number = axisGap(x.bounds, bounds);
        // A union's axis gap bounds every leaf gap from below, also after
        // translating both extrema by the same offset. Every skipped leaf
        // would take the separated branch and leave the minimum as it is.
        if (lower > separation && lower + skin >= margin) continue;
      }
      readRange(x, start, end);
    }
  }
  for (const edge of edges) {
    const { aSite, bSite } = edge;
    const [p, q]: readonly [IHumanGroupSite, IHumanGroupSite] = edge.b.subject === b
      ? [aSite, bSite]
      : [bSite, aSite];
    const distance: number = AutoMovieEngineVector3.distance(
      p.point,
      offset === undefined
        ? q.point
        : AutoMovieEngineVector3.add(q.point, offset),
    );
    const dot: number = AutoMovieEngineVector3.dot(p.normal, q.normal);
    if (distance > site || dot >= 0)
      throw refuse(
        axis, { a, b, time, distance }, "the displayed contact points must coincide and face each other",
      );
    const held: number | undefined = material.get(edge);
    if (held === undefined)
      throw refuse(
        axis, { a, b, time }, "the named regions have no corresponding material contact",
      );
    margin = Math.min(margin, held, site - distance);
    if (offset === undefined)
      // The change of the dot of two unit normals is bounded by their total
      // angle travelled. Use that margin without taking an inverse cosine.
      facing = Math.min(facing, AutoMovieEngineMath.adjacentFloat64(-dot, false));
  }
  return { distance: margin, angle: facing };

  function readRange(x: IHumanGroupShape, start: number, end: number): void {
    for (let i: number = start; i < end; ++i) {
      const y: IHumanGroupShape = right.shapes[i]!;
      const yBounds: IShapeBounds = offset === undefined
        ? y.bounds
        : shifted[i] ??= translateBounds(y.bounds, offset);
      const gap: number = axisGap(x.bounds, yBounds);
      const matching: readonly IHumanGroupPlacedEdge[] = gap <= site && edges.length !== 0
        ? edges.filter((edge): boolean => matches(edge, x, y))
        : NO_EDGES;
      if (gap > 0 && matching.length === 0) {
        margin = Math.min(margin, gap + skin);
        continue;
      }
      const shapeA: ShapeContact = x.query.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(x.query.shape);
      const shapeB: ShapeContact = y.query.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(y.query.shape);
      const distance = AutoMovieEnginePhysics.readShapePairContact(
        shapeA,
        shapeB,
        x.pose,
        offset === undefined
          ? y.pose
          : {
              ...y.pose,
              position: AutoMovieEngineVector3.add(y.pose.position, offset),
            },
        [x.bounds, yBounds],
      ).distance;
      if (distance < -skin)
        throw refuse(
          axis,
          {
            first: { subject: a, bone: x.bone, shape: x.query.shape.id, position: x.pose.position },
            second: { subject: b, bone: y.bone, shape: y.query.shape.id },
            time,
            distance,
          },
          "the placed bodies interpenetrate beyond the film bound",
        );
      margin = Math.min(margin, distance + skin);
      if (distance <= site)
        for (const edge of matching) {
          const p = edge.a.subject === a ? edge.aSite : edge.bSite;
          const q = edge.a.subject === a ? edge.bSite : edge.aSite;
          if (onSurface(p, x.pose, shapeA) && onSurface(q, y.pose, shapeB))
            material.set(edge, Math.max(material.get(edge) ?? 0, site - distance));
        }
    }
  }

  function matches(edge: IHumanGroupEdge, x: IHumanGroupShape, y: IHumanGroupShape): boolean {
    return edge.a.subject === a
      ? edge.a.bone === x.bone && edge.b.bone === y.bone
      : edge.b.bone === x.bone && edge.a.bone === y.bone;
  }
}

function translateBounds(bounds: IShapeBounds, offset: IAutoMovieVector3): IShapeBounds {
  return {
    min: AutoMovieEngineVector3.add(bounds.min, offset),
    max: AutoMovieEngineVector3.add(bounds.max, offset),
  };
}

function onSurface(
  site: IHumanGroupSite,
  pose: IAutoMovieRigidTransform,
  shape: ShapeContact,
): boolean {
  const contact = shape.nearest(pose, site.point, site.point);
  return Math.abs(contact.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(contact.normal, site.normal) > 0;
}

function axisGap(a: IShapeBounds, b: IShapeBounds): number {
  return Math.max(
    b.min.x - a.max.x,
    a.min.x - b.max.x,
    b.min.y - a.max.y,
    a.min.y - b.max.y,
    b.min.z - a.max.z,
    a.min.z - b.max.z,
  );
}

type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
type IShapeBounds = IAutoMoviePhysicalShapeBounds.IResult;

const NO_EDGES: readonly never[] = [];
