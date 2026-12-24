import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieModelYieldCord,
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
  IAutoMovieRigSiteOnLoose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICordCourse } from "./ICordCourse";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { cordCourse } from "./cordCourse";
import { cordCurvature } from "./cordCurvature";
import { cordError } from "./cordError";
import { cordLength } from "./cordLength";
import { cordPiece } from "./cordPiece";
import { cordWay } from "./cordWay";
import { looseId } from "./looseId";
import { partPlace } from "./partPlace";
import { rigLosses } from "./rigLosses";
import { siteId } from "./siteId";

/**
 * Make a loose cord of each long limp part of a model.
 *
 * The centreline of the part is its shape without strain and gives its length, the section its
 * radius, and its mass the weight for each metre, with that of the parts that lie on it spread over the
 * whole. It is divided from hold to hold into equal pieces of the length `cordLength`, or as short as
 * a stated `deviation` needs along the centreline and in the curve in which a limp cord hangs there.
 *
 * A site that holds the cord keeps the nearest point of it on its link. An end that nothing holds is free,
 * and with no hold at all the cord lies loose. Every other site on the part, and each part that lies on
 * it, follows the nearest place of the cord.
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
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  const root: IAutoMovieRigidTransform = tree.frames.get(tree.root)!;
  const toRoot = AutoMovieGeometryRigidTransform.prepareRelative(root);
  const pointToRoot = AutoMovieGeometryRigidTransform.prepareLocalPoint(root);
  const cords: readonly ILaidCord[] = listLong(source).flatMap((long): readonly ILaidCord[] => {
    if (stated.has(long.id)) return [];
    const laid: ILaidCord | string = lay(long);
    if (typeof laid !== "string") return [laid];
    losses.push([long.id, laid]);
    return [];
  });
  report.push(...rigLosses(losses));
  const carriers: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact) => [siteId(tree, contact.id), contact.part]),
  );
  return {
    parts: new Set(cords.flatMap(({ parts, carried }) => [...parts, ...carried])),
    loose: cords.map(({ cord }) => cord),
    sites: sites.map((site): IAutoMovieRigSite => {
      const part: string | undefined = carriers.get(site.id);
      if (site.on.type !== "link" || part === undefined) return site;
      const on: ILaidCord | undefined = cords.find(({ parts, carried, held }) =>
        (parts.has(part) || carried.includes(part)) && !held.has(site.id));
      if (on === undefined) return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: { type: "loose", id: on.cord.id, points: on.at(position), rotation },
      };
    }),
  };

  /** Lay a part out, or say why it stays rigid. */
  function lay({ id, parts, give }: ILongPart): ILaidCord | string {
    const course: ICordCourse | null = cordCourse(parts.flatMap((part) =>
      (source.solids[part] ?? []).map((solid): IAutoMoviePhysicalShape => ({
        ...solid,
        transform: toRoot(solid.transform),
      }))));
    if (course === null)
      return "A limp part whose solids follow no line stays rigid.";
    const own: number = weigh(parts);
    if (own <= 0) return "A limp part without a mass stays rigid.";
    const carried: readonly string[] = (give.carries ?? []).filter((part) => !parts.includes(part));
    const mass: number = own + weigh(carried);
    const way = cordWay(course);
    const { closed } = course;
    const holds: readonly IHold[] = give.held.flatMap((contact): readonly IHold[] => {
      const site: IAutoMovieRigSite | undefined = sites.find((one) => one.id === siteId(tree, contact));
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
    const marks: number[] = [];
    for (const mark of [0, ...holds.map((hold) => hold.way), ...(closed ? [] : [way.length])].sort((a, b) => a - b))
      if (marks.every((other) => Math.abs(other - mark) > same) && !(closed && way.length - mark <= same))
        marks.push(mark);
    const spans: readonly ISpan[] = marks.flatMap((from, index): readonly ISpan[] => {
      const next: number | undefined = marks[index + 1] ?? (closed ? way.length : undefined);
      return next === undefined ? [] : [{ from, length: next - from }];
    });
    const curvature: number = Math.max(way.bend, ...hanging(holds.map((hold) => hold.way)));
    const longest: number = Math.min(
      cordLength(give.matter, mass / way.length, way.length),
      give.deviation === undefined ? Infinity : cordPiece(curvature, give.deviation),
    );
    // A ring needs three points, and any other cord two pieces to bend.
    const least: number = Math.ceil((closed ? 3 : 2) / spans.length);
    const ways: number[] = [];
    for (const { from, length } of spans) {
      const count: number = Math.max(least, Math.ceil(length / longest));
      for (let step: number = 0; step < count; ++step) ways.push(from + (length * step) / count);
    }
    if (!closed) ways.push(way.length);
    const points: readonly IAutoMovieVector3[] = ways.map(way.at);
    const lengths: readonly number[] = points.slice(closed ? 0 : 1).map((point, index) =>
      AutoMovieGeometryVector3.distance(closed ? point : points[index]!, closed ? points[(index + 1) % points.length]! : point));
    const whole: number = lengths.reduce((sum, length) => sum + length, 0);
    const widest: number = Math.max(...lengths);
    losses.push([
      id,
      `${give.deviation === undefined ? "It states no deviation." : `Its deviation of ${give.deviation} m is kept at rest and for a limp part that hangs there.`} Its pieces are up to ${widest} m long and miss its own curve, and that in which a limp part would hang there, by up to ${cordError(curvature, widest)} m.`,
    ]);
    if (course.radius - course.thinnest > ROUNDING * course.radius)
      losses.push([id, `Its radius goes from ${course.thinnest} m to ${course.radius} m. It touches with the greater one everywhere, and its weight and its resistance to bending are the same along the whole length.`]);
    if (carried.length > 0)
      losses.push([id, "What lies on it follows its nearest place, touches nothing by itself, and its weight is spread over the whole."]);
    if (course.flat !== null)
      losses.push([id, "It is taken as even matter where it bends within its flat side, and it meets others as a round cord of the same cross section."]);
    const fixed: Map<string, number[]> = new Map();
    const seen: Set<number> = new Set();
    for (const { link, way: held } of holds) {
      const point: number = nearestOf(held);
      if (seen.has(point)) continue;
      seen.add(point);
      fixed.set(link, [...(fixed.get(link) ?? []), point]);
    }
    const at = (place: IAutoMovieVector3): readonly IAutoMovieRigSiteOnLoose.IPoint[] => between(way.nearest(place));
    const { flat } = course;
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
        ...(carried.length === 0 ? {} : { carries: carried.flatMap((part): readonly IAutoMovieRigLooseMatter.ICarried[] => {
          const place: IAutoMovieVector3 | null = partPlace(source, part);
          return place === null ? [] : [{
            part,
            points: at(pointToRoot(place)),
            ...((source.solids[part] ?? []).length > 0 ? {} : { bends: true }),
          }];
        }) }),
        radius: course.radius,
        density: mass / whole,
        stretch: give.matter.stretch,
        bend: give.matter.bend,
        twist: give.matter.twist,
        damping: give.matter.damping,
        ...(flat === null ? {} : { flat: {
          out: Float64Array.from(lengths.flatMap((_, index) => AutoMovieGeometryVector3.toTuple(outAt(flat, index)))),
          bend: give.matter.bend * Math.max(...flat.map((side) => side.stiffer)),
        } }),
      },
    };

    /** The way out of the flat side in the middle of a piece, square to the piece. */
    function outAt(flat: readonly ICordCourse.ISide[], index: number): IAutoMovieVector3 {
      const { out } = flat[way.side((ways[index]! + (ways[index + 1] ?? way.length)) / 2)]!;
      const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.subtract(points[(index + 1) % points.length]!, points[index]!),
      );
      return AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.addScaled(out, along, -AutoMovieGeometryVector3.dot(out, along)),
      );
    }

    /** Bound the bend of a limp cord between each hold and the next one. A free end hangs straight. */
    function hanging(held: readonly number[]): readonly number[] {
      const order: readonly number[] = [...held].sort((a, b) => a - b);
      return order.flatMap((from, index): readonly number[] => {
        const next: number | undefined = order[index + 1];
        const to: number | undefined = next ?? (closed ? order[0]! + way.length : undefined);
        return to === undefined || to - from <= same
          ? []
          : [cordCurvature(way.at(from), way.at(to % way.length), to - from)];
      });
    }

    function nearestOf(held: number): number {
      return between(held).reduce((best, one) => one.weight > best.weight ? one : best).index;
    }

    /** The points on both sides of a way, by how near each is. */
    function between(held: number): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
      const after: number = ways.findIndex((one) => one > held);
      const next: number = after === -1 ? ways.length : after;
      const from: number = next - 1;
      const end: number | undefined = ways[next] ?? (closed ? way.length : undefined);
      if (end === undefined) return [{ index: from, weight: 1 }];
      const weight: number = (held - ways[from]!) / (end - ways[from]!);
      return [{ index: from, weight: 1 - weight }, { index: next % ways.length, weight }].filter((one) => one.weight > 0);
    }
  }

  /** The mass of some parts together, kilograms. */
  function weigh(parts: readonly string[]): number {
    return parts.reduce((sum, part) => sum + (source.masses[part] ?? 0), 0);
  }

  /** A frame of a link in the root. */
  function placeOf(link: string, frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return AutoMovieGeometryRigidTransform.prepareCompose(toRoot(tree.frames.get(link)!))(frame);
  }
}

/** A long limp part of the declaration, and the parts that it is in the model, one for each bar. */
interface ILongPart {
  readonly id: string;
  readonly parts: readonly string[];
  readonly give: IAutoMovieModelYieldCord;
}

/** A long part that was laid out. */
interface ILaidCord {
  readonly parts: ReadonlySet<string>;

  /** Ids of the parts that lie on it. */
  readonly carried: readonly string[];

  /** Ids of the sites that hold it. */
  readonly held: ReadonlySet<string>;

  /** The points that carry a place, given in the frame of the root. */
  readonly at: (place: IAutoMovieVector3) => readonly IAutoMovieRigSiteOnLoose.IPoint[];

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
 * Join the parts of the model that one declared part became.
 *
 * Each bar of a bent part is a part of its own, and its innermost source names the declared part
 * and the number of the bar.
 */
function listLong(source: IModelSource): readonly ILongPart[] {
  const sources: Map<string, IModelSource["features"][number]["source"]> = new Map();
  for (const { partId, source: own } of source.features) {
    if (typeof own.feature === "string") continue;
    const before = sources.get(partId);
    if (before === undefined || own.path.length > before.path.length) sources.set(partId, own);
  }
  const groups: Map<string, { readonly give: IAutoMovieModelYieldCord; readonly bars: { readonly part: string; readonly order: number }[] }> = new Map();
  for (const [part, give] of Object.entries(source.yields)) {
    if (give.type !== "cord") continue;
    const own = sources.get(part);
    const name: string = own === undefined
      ? part
      : own.path.length === 1 ? own.path[0]! : JSON.stringify(own.path);
    const group = groups.get(name) ?? { give, bars: [] };
    group.bars.push({ part, order: typeof own?.feature === "number" ? own.feature : 0 });
    groups.set(name, group);
  }
  return [...groups].map(([name, { give, bars }]) => ({
    id: bars.length === 1 ? bars[0]!.part : name,
    parts: bars.sort((a, b) => a.order - b.order).map(({ part }) => part),
    give,
  }));
}

/** The share of a length that counts as rounding. */
const ROUNDING: number = 1e-9;
