import {
  AutoMovieGeometryCordCourseOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
  IAutoMovieRigSiteOnLoose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import type { ILimpPart } from "./ILimpPart";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { carriedParts } from "./carriedParts";
import { cordMarks } from "./cordMarks";
import { cordPointsFit } from "./cordPointsFit";
import { limpParts } from "./limpParts";
import { looseId } from "./looseId";
import { partPlace } from "./partPlace";
import { pointsAtWay } from "./pointsAtWay";
import { rigLosses } from "./rigLosses";
import { rigProperty } from "./rigProperty";
import { siteId } from "./siteId";

/**
 * Make a loose cord of each long limp part of a model.
 *
 * The centreline of the part is its shape without strain and gives its length, the section its
 * radius, and its mass the weight for each metre. It is divided from hold to hold into equal pieces of the bending length from `AutoMoviePhysicsCordMechanics`, or as short as
 * a stated `deviation` needs along the centreline and in the curve in which a limp cord hangs there.
 *
 * A site that holds the cord keeps the nearest point of it on its link. An end that nothing holds is free,
 * and with no hold at all the cord lies loose. Every other site on the part, and each part that lies on
 * it, follows the nearest place of the cord. A stiff part weighs and touches there (`carriedParts`). A flat
 * cord touches with half of its thickness.
 *
 * @param sites The sites of the model, those of a limp sheet already on it.
 * @param taken Ids of the links and the sites.
 */
export function partCords(
  source: IModelSource,
  tree: IModelTree,
  sites: readonly IAutoMovieRigSite[],
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): ILimpParts<IAutoMovieRigLooseCord> {
  if (source.omitMass) return { parts: new Set(), sites, loose: [] };
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  const root: IAutoMovieRigidTransform = tree.frames.get(tree.root)!;
  const toRoot = AutoMovieGeometryRigidTransform.prepareRelative(root);
  const pointToRoot = AutoMovieGeometryRigidTransform.prepareLocalPoint(root);
  const readPlace = partPlace.reader(source);
  /** The first site of each id. */
  const siteById: Map<string, IAutoMovieRigSite> = new Map();
  for (const site of sites) if (!siteById.has(site.id)) siteById.set(site.id, site);
  /** What lays a frame of a link in the root, for each link that was asked for. */
  const places: Map<string, ReturnType<typeof AutoMovieGeometryRigidTransform.prepareCompose>> = new Map();
  const cords: readonly ILaidCord[] = limpParts(source, "cord").flatMap(
    (long): readonly ILaidCord[] => {
      if (stated.has(long.id)) return [];
      const laid: ILaidCord | string | null = lay(long);
      if (laid === null) return [];
      if (typeof laid !== "string") return [laid];
      losses.push([long.id, laid]);
      return [];
    },
  );
  report.push(...rigLosses(losses));
  const carriers: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact) => [siteId(tree, contact.id), contact.part]),
  );
  /** The cords that a part is in or lies on, in their order. */
  const cordsOf: Map<string, ILaidCord[]> = new Map();
  for (const cord of cords)
    for (const part of new Set([...cord.parts, ...cord.carried])) {
      const others: ILaidCord[] | undefined = cordsOf.get(part);
      if (others === undefined) cordsOf.set(part, [cord]);
      else others.push(cord);
    }
  /** First cord carrying each part, plus O(1) fallbacks only for sites held by that first cord. */
  const firstCord: Map<string, ILaidCord> = new Map();
  const heldFallbacks: Map<string, Map<string, ILaidCord | null>> = new Map();
  for (const [part, list] of cordsOf) {
    const first = list[0]!;
    firstCord.set(part, first);
    if (first.held.size === 0) continue;
    const fallbacks: Map<string, ILaidCord | null> = new Map();
    for (const siteIdHeld of first.held) {
      let alternate: ILaidCord | null = null;
      for (let i: number = 1; i < list.length; ++i) {
        if (!list[i]!.held.has(siteIdHeld)) {
          alternate = list[i]!;
          break;
        }
      }
      fallbacks.set(siteIdHeld, alternate);
    }
    heldFallbacks.set(part, fallbacks);
  }
  return {
    parts: new Set(cordsOf.keys()),
    loose: cords.map(({ cord }) => cord),
    sites: sites.map((site): IAutoMovieRigSite => {
      const part: string | undefined = carriers.get(site.id);
      if (site.on.type !== "link" || part === undefined) return site;
      const first: ILaidCord | undefined = firstCord.get(part);
      if (first === undefined) return site;
      const on: ILaidCord | null | undefined = first.held.has(site.id)
        ? heldFallbacks.get(part)?.get(site.id)
        : first;
      if (on === undefined || on === null) return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: { type: "loose", id: on.cord.id, points: on.at(position), rotation },
      };
    }),
  };

  /** Lay a part out, or say why it stays rigid. */
  function lay(
    { id, parts, give }: ILimpPart<"cord">,
  ): ILaidCord | string | null {
    const read = <Value>(result: IAutoMovieStagingResult<Value>): Value | null =>
      rigProperty(report, ["yields", parts[0]!], result);
    const course: AutoMovieGeometryCordCourseOperations.ICordCourse | null =
      AutoMovieGeometryCordCourseOperations.cordCourse(
        parts.flatMap((part) =>
          (source.solids[part] ?? []).map(
            (solid): IAutoMoviePhysicalShape => ({
              ...solid,
              transform: toRoot(solid.transform),
            }),
          ),
        ),
      );
    if (course === null)
      return "A limp part whose solids follow no line stays rigid.";
    const own: number = weigh(parts);
    if (own <= 0) return "A limp part without a mass stays rigid.";
    const members: ReadonlySet<string> = new Set(parts);
    const carried: readonly string[] = (give.carries ?? []).filter(
      (part) => !members.has(part),
    );
    const way = AutoMovieGeometryCordCourseOperations.cordWay(course);
    const { closed } = course;
    const holds: readonly IHold[] = give.held.flatMap((
      contact,
    ): readonly IHold[] => {
      const site: IAutoMovieRigSite | undefined = siteById.get(siteId(tree, contact));
      if (site?.on.type === "loose") return [];
      // A joint whose contact is a bare point has no site. Its link is the same frame.
      const link: string = site?.on.id ?? contact;
      if (!tree.frames.has(link)) return [];
      const { position } = site?.on.type === "link"
        ? placeOf(link, site.on.frame)
        : toRoot(tree.frames.get(link)!);
      return [{ link, way: way.nearest(position) }];
    });
    if (give.held.length > 0 && holds.length === 0)
      return "A limp part whose holds lie on no link stays rigid.";
    const same: number = ROUNDING * way.length;
    const marks: readonly number[] = cordMarks(holds.map((hold) => hold.way), way.length, closed, same);
    const spans: readonly ISpan[] = marks.flatMap((
      from,
      index,
    ): readonly ISpan[] => {
      const next: number | undefined = marks[index + 1] ?? (closed ? way.length : undefined);
      return next === undefined ? [] : [{ from, length: next - from }];
    });
    const curvature: number | null = hanging(holds.map((hold) => hold.way));
    // What the cord carries contributes to its bending load.
    const loaded: number | null = read(
      AutoMoviePhysicsCordMechanics.density({
        mass: own,
        spread: weigh(carried),
        length: way.length,
      }),
    );
    if (loaded === null) return null;
    const bending: number | null = read(
      AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: give.matter.bend,
        density: loaded,
        gravity: AutoMovieGeometryGravity.STANDARD,
        whole: way.length,
      }),
    );
    const limit: number | null = give.deviation === undefined || curvature === null
      ? Infinity
      : read(
          AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
            curvature,
            deviation: give.deviation,
          }),
        );
    if (curvature === null || bending === null || limit === null) return null;
    const division: AutoMoviePhysicsCordMechanics.IDivision | null = read(
      AutoMoviePhysicsCordMechanics.divide({
        lengths: spans.map(({ length }) => length),
        bending,
        limit,
        type: closed ? "closed" : "open",
      }),
    );
    if (division === null) return null;
    const { counts, points: total } = division;
    if (!cordPointsFit(total, report, ["yields", parts[0]!])) return null;
    const ways: number[] = [];
    for (const [index, { from, length }] of spans.entries()) {
      const count: number = counts[index]!;
      for (let step: number = 0; step < count; ++step)
        ways.push(from + (length * step) / count);
    }
    if (!closed) ways.push(way.length);
    const points: readonly IAutoMovieVector3[] = ways.map(way.at);
    const lengths: readonly number[] = points.slice(closed ? 0 : 1).map(
      (point, index) =>
        AutoMovieGeometryVector3.distance(
          closed ? point : points[index]!,
          closed ? points[(index + 1) % points.length]! : point,
        ),
    );
    const whole: number = lengths.reduce((sum, length) => sum + length, 0);
    const widest: number = lengths.reduce(
      (largest, length) => Math.max(largest, length),
      0,
    );
    // A piece that holds a whole turn has nearly no chord, so its length along the way counts.
    const error: number | null = read(
      AutoMoviePhysicsCordMechanics.chordError({
        curvature,
        piece: spans.reduce(
          (largest, { length }, index) => Math.max(largest, length / counts[index]!),
          0,
        ),
      }),
    );
    if (error === null) return null;
    losses.push([
      id,
      `${give.deviation === undefined ? "It states no deviation." : `Its deviation of ${give.deviation} m is kept at rest and for a limp part that hangs there.`} Its pieces are up to ${widest} m long and miss its own curve, and that in which a limp part would hang there, by up to ${error} m.`,
    ]);
    if (course.radius - course.thinnest > ROUNDING * course.radius)
      losses.push([id, `Its radius goes from ${course.thinnest} m to ${course.radius} m. It touches with the greater one everywhere, and its weight and its resistance to bending are the same along the whole length.`]);
    if (carried.length > 0)
      losses.push([id, "What lies on it follows its nearest place and weighs there. It touches others there as a ball of its least thickness. What has no solid bends with the cord, and its weight is spread over the whole."]);
    const { flat } = course;
    const rigidity: number | null = flat === null
      ? null
      : read(
          AutoMoviePhysicsCordMechanics.bendingFromMoments({
            bend: give.matter.bend,
            ratio: flat.reduce(
              (largest, side) => Math.max(largest, side.stiffer),
              0,
            ),
          }),
        );
    if (flat !== null)
      losses.push([id, rigidity === null
        ? "Its transverse rigidity cannot be represented. It bends and touches as a round cord of the same area."
        : "It is taken as even matter where it bends within its flat side, and it touches others with half of its thickness, also where it stands on its edge."]);
    const fixed: Map<string, number[]> = new Map();
    const ownerByPoint: Map<number, string> = new Map();
    for (const { link, way: held } of holds) {
      const point: number = nearestOf(held);
      const owner: string | undefined = ownerByPoint.get(point);
      if (owner !== undefined) {
        if (owner !== link)
          losses.push([
            id,
            `Its hold on "${link}" meets the same cord point ${point} as "${owner}", so "${owner}" keeps that point.`,
          ]);
        continue;
      }
      ownerByPoint.set(point, link);
      const others: number[] | undefined = fixed.get(link);
      if (others === undefined) fixed.set(link, [point]);
      else others.push(point);
    }
    const at = (
      place: IAutoMovieVector3,
    ): readonly IAutoMovieRigSiteOnLoose.IPoint[] => between(
      way.nearest(place),
    );
    const { carries, spread } = carriedParts(
      source, carried, (place) => at(pointToRoot(place)), readPlace,
    );
    const density: number | null = read(
      AutoMoviePhysicsCordMechanics.density({ mass: own, spread, length: whole }),
    );
    if (density === null) return null;
    return {
      parts: new Set(parts),
      carried,
      held: new Set(give.held.map((contact) => siteId(tree, contact))),
      at,
      cord: {
        type: "cord",
        id: looseId(id, taken),
        closed,
        rest: Float64Array.from(points.flatMap((point) => AutoMovieGeometryVector3.toTuple(point))),
        fixed: [...fixed].map(([link, own]): IAutoMovieRigLooseMatter.IFixed => ({
          link,
          points: Uint32Array.from(own),
        })),
        material: source.solids[parts[0]!]![0]!.material,
        parts,
        ...(carries.length === 0 ? {} : { carries }),
        radius: course.radius,
        ...(give.ends === undefined ? {} : { ends: give.ends }),
        density,
        stretch: give.matter.stretch,
        bend: give.matter.bend,
        twist: give.matter.twist,
        damping: give.matter.damping,
        ...(flat === null || rigidity === null ? {} : { flat: {
          out: Float64Array.from(lengths.flatMap((_, index) => AutoMovieGeometryVector3.toTuple(outAt(flat, index)))),
          thickness: flat.reduce((largest, side) => Math.max(largest, side.thickness), 0),
          bend: rigidity,
        } }),
      },
    };

    /** The way out of the flat side in the middle of a piece, square to the piece. */
    function outAt(
      flat: readonly AutoMovieGeometryCordCourseOperations.ICordCourse.ISide[],
      index: number,
    ): IAutoMovieVector3 {
      const { out } = flat[way.side(
        (ways[index]! + (ways[index + 1] ?? way.length)) / 2,
      )]!;
      return AutoMovieGeometryCordCourseOperations.orthogonalizeSegmentNormal(
        out,
        points[index]!,
        points[(index + 1) % points.length]!,
      );
    }

    /** Bound the bend of a limp cord between each hold and the next one. A free end hangs straight. */
    function hanging(held: readonly number[]): number | null {
      const order: readonly number[] = [...held].sort((a, b) => a - b);
      let bound: number | null = way.bend;
      let assumed: boolean = false;
      for (const [index, from] of order.entries()) {
        const to: number | undefined = order[index +
          1] ??
          (closed ? order[0]! + way.length : undefined);
        if (to === undefined || to - from <= same) continue;
        const first: IAutoMovieVector3 = way.at(from);
        const last: IAutoMovieVector3 = way.at(closed ? to % way.length : to);
        // Rounding can leave a straight way shorter or longer than its ends are apart.
        const fit: AutoMoviePhysicsCordMechanics.IFit | null = read(
          AutoMoviePhysicsCordMechanics.fitLength({
            length: to - from,
            before: 0,
            after: 0,
            apart: AutoMovieGeometryVector3.distance(first, last),
            stretchable: false,
          }),
        );
        if (fit === null) {
          bound = null;
          continue;
        }
        const hung: IAutoMovieStagingResult<number> = AutoMoviePhysicsCordMechanics.catenaryCurvature({
          from: first,
          to: last,
          length: fit.free,
        });
        // Every span assumes the same vertical axis, so only the first warns of it.
        const curvature: number | null = read(assumed ? { ...hung, warnings: [] } : hung);
        assumed = true;
        if (curvature === null) bound = null;
        else if (bound !== null) bound = Math.max(bound, curvature);
      }
      return bound;
    }

    function nearestOf(held: number): number {
      return between(held).reduce((best, one) =>
        one.weight > best.weight ? one : best,
      ).index;
    }

    function between(held: number): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
      return pointsAtWay(ways, held, closed ? way.length : null);
    }
  }

  /** The mass of some parts together, kilograms. */
  function weigh(parts: readonly string[]): number {
    return parts.reduce((sum, part) => sum + (source.masses[part] ?? 0), 0);
  }

  /** A frame of a link in the root. */
  function placeOf(
    link: string,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    let place = places.get(link);
    if (place === undefined) {
      place = AutoMovieGeometryRigidTransform.prepareCompose(toRoot(tree.frames.get(link)!));
      places.set(link, place);
    }
    return place(frame);
  }
}

/** A long part that was laid out. */
interface ILaidCord {
  readonly parts: ReadonlySet<string>;

  /** Ids of the parts that lie on it. */
  readonly carried: readonly string[];

  /** Ids of the sites that hold it. */
  readonly held: ReadonlySet<string>;

  /** The points that carry a place, given in the frame of the root. */
  readonly at: (
    place: IAutoMovieVector3,
  ) => readonly IAutoMovieRigSiteOnLoose.IPoint[];

  readonly cord: IAutoMovieRigLooseCord;
}

/** Where a link holds a cord, by the way along it. */
interface IHold {
  readonly link: string;
  readonly way: number;
}

/** A stretch of a cord from one mark to the next. */
interface ISpan {
  readonly from: number;
  readonly length: number;
}

/**
 * Dimensionless relative length tolerance (1e-9, i.e., 1 nm per metre, ~4.5e6 binary64 ulps)
 * absorbing rigid-transform and arc-length rounding along centreline spans from
 * `AutoMovieGeometryCordCourseOperations` across metre-scale models.
 */
const ROUNDING: number = 1e-9;
