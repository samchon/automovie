import type {
  IAutoMovieModel,
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigAxis,
  IAutoMovieRigCoordinate,
  IAutoMovieSkinFloor,
  IAutoMovieSkinReading,
  IAutoMovieSkinRig,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareRigNumbers } from "../rig-pose/prepareRigNumbers";
import type { IReadingReport } from "../rig-reading/IReadingReport";
import type { IRigLayout } from "../rig-reading/IRigLayout";
import { openReport } from "../rig-reading/openReport";
import { readRigLaws } from "../rig-reading/readRigLaws";
import { validateDrivenCurve } from "../shape-validation/validateDrivenCurve";
import { tellRigCoordinate } from "./tellRigCoordinate";
import { tellRigFindings } from "./tellRigFindings";

/**
 * Check the rig of a drawn model and what the model names of it.
 *
 * The links, joints, channels, couplings and shares are read by the laws that a moved rig is read
 * by. The twists, floors and readings name links and coordinates that the rig has, and so do the
 * weights of the morph targets. A pose leaves a twist or a floor out that names something else,
 * and such a weight reads zero, so each is told here.
 *
 * What only a solve of motion asks, such as masses, is checked where a motion takes it.
 */
export function validateSkinRig(
  { rig: own, parts }: Pick<IAutoMovieModel, "rig" | "parts">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const at: string = `${path}.rig`;
  const readings: readonly IAutoMovieSkinReading[] = own?.readings ?? [];
  const report: IReadingReport = openReport();
  const layout: IRigLayout | null = own
    ? readRigLaws(own.rig, report).layout
    : null;
  tellRigFindings(report, `${at}.rig`, collector);
  // Joints that make no tree give the links no order in which a floor or a twist could be read.
  if (layout && !layout.whole) return;
  const numberOf: (name: IAutoMovieRigCoordinate) => number =
    prepareRigNumbers(layout?.coordinates ?? [], layout?.numbers);
  if (own && layout) {
    const linkIndex: ReadonlyMap<string, number> = new Map(
      layout.links.map(({ id }, index) => [id, index]),
    );
    validateReadings(own, at, collector);
    validateTwists(own, layout, linkIndex, numberOf, at, collector);
    own.floors?.forEach((floor, index): void =>
      validateFloor(
        floor,
        layout,
        linkIndex,
        numberOf,
        `${at}.floors[${index}]`,
        collector,
      ),
    );
  }

  const readingAxes: Map<string, { readonly count: number; readonly names: ReadonlySet<string> }> = new Map();
  for (const { id, axes } of readings)
    if (!readingAxes.has(id))
      readingAxes.set(id, { count: axes.length, names: new Set(axes.map((axis) => axis.id)) });

  parts.forEach(({ geometry }, part): void => {
    if (geometry.type !== "mesh") return;
    geometry.mesh.targets?.forEach(({ weight }, target): void => {
      if (!weight) return;
      const wp: string = `${path}.parts[${part}].geometry.mesh.targets[${target}].weight`;
      if (weight.factors.length === 0)
        collector.push("type", `${wp}.factors`, "a weight needs at least one factor", weight.factors);
      weight.factors.forEach(({ coordinate, curve }, index): void => {
        const fp: string = `${wp}.factors[${index}]`;
        if (numberOf(coordinate) < 0 && !isRead(readingAxes, coordinate))
          tellRigCoordinate(coordinate, `${fp}.coordinate`, collector);
        validateDrivenCurve(curve, `${fp}.curve`, collector);
      });
    });
  });
}

function validateReadings(
  { rig, readings = [] }: IAutoMovieSkinRig,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const joints: ReadonlySet<string> = new Set(
    (rig.joints ?? []).map(({ id }) => id),
  );
  const taken: Set<string> = new Set(
    [...(rig.joints ?? []), ...(rig.shares ?? []), ...(rig.channels ?? [])].map(
      ({ id }) => id,
    ),
  );
  readings.forEach(({ id, joint, axes }, index): void => {
    const rp: string = `${path}.readings[${index}]`;
    if (taken.has(id))
      collector.push("type", `${rp}.id`, `"${id}" names a joint, share, channel or reading already`, id);
    taken.add(id);
    if (!joints.has(joint))
      collector.push("type", `${rp}.joint`, `"${joint}" is not a joint of this rig`, joint);
    if (axes.length < 1 || axes.length > 3)
      collector.push("range", `${rp}.axes`, "a reading has one to three axes", axes.length);
    const seenAxes: Set<string> = new Set();
    axes.forEach((axis: IAutoMovieRigAxis, k): void => {
      const ap: string = `${rp}.axes[${k}]`;
      if (seenAxes.has(axis.id))
        collector.push("type", `${ap}.id`, `the axis "${axis.id}" is named twice`, axis.id);
      seenAxes.add(axis.id);
      if (axis.motion !== "turn")
        collector.push("type", `${ap}.motion`, "a reading reads turns", axis.motion);
      if (AutoMovieGeometryVector3.dot(axis.direction, axis.direction) === 0)
        collector.push("range", `${ap}.direction`, "an axis needs a direction", axis.direction);
    });
  });
}

function validateTwists(
  { rig, twists = [] }: IAutoMovieSkinRig,
  { coordinates }: Pick<IRigLayout, "coordinates">,
  linkIndex: ReadonlyMap<string, number>,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const given: ReadonlySet<number> = new Set(
    (rig.couplings ?? []).flatMap((coupling) =>
      "follower" in coupling ? [numberOf(coupling.follower)] : [],
    ),
  );
  twists.forEach((twist, index): void => {
    const tp: string = `${path}.twists[${index}]`;
    const { parent, end, fraction, carriesEnd } = twist;
    const follower: number = turnOf(coordinates, numberOf, twist.follower, `${tp}.follower`, collector);
    if (follower >= 0 && given.has(follower))
      collector.push("type", `${tp}.follower`, "a coupling gives this coordinate its value already", twist.follower);
    if (carriesEnd && parent === null)
      collector.push("type", `${tp}.parent`, "a segment that carries its end's twist needs the link to measure it from", parent);
    // Without a far end the fraction is one more than the weight of a roll, which runs from -1 to 1.
    const most: number = end === null ? 2 : 1;
    if (!(fraction >= 0 && fraction <= most))
      collector.push("range", `${tp}.fraction`, `a fraction of this segment lies from 0 to ${most}`, fraction);
    for (const end of ["segment", "parent", "end"] as const) {
      const name: string | null = twist[end];
      if (name !== null && !linkIndex.has(name))
        collector.push("type", `${tp}.${end}`, `"${name}" is not a link of this rig`, name);
    }
  });
}

function validateFloor(
  floor: IAutoMovieSkinFloor,
  { links, coordinates }: Pick<IRigLayout, "links" | "coordinates">,
  linkIndex: ReadonlyMap<string, number>,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const { ceiling, chain, end, points }: IAutoMovieSkinFloor = floor;
  validatePlane(floor, path, collector);
  if (ceiling) {
    validatePlane(ceiling, `${path}.ceiling`, collector);
    if (!linkIndex.has(ceiling.link))
      collector.push("type", `${path}.ceiling.link`, `"${ceiling.link}" is not a link of this rig`, ceiling.link);
  }
  if (end.clearance < 0)
    collector.push("range", `${path}.end.clearance`, "clearance must be metres at least zero", end.clearance);
  if (chain.length === 0)
    collector.push("type", `${path}.chain`, "a floor needs at least one turn", chain);
  const turned: readonly number[] = chain.map((
    { coordinate, clearance },
    index,
  ): number => {
    const cp: string = `${path}.chain[${index}]`;
    if (clearance < 0)
      collector.push("range", `${cp}.clearance`, "clearance must be metres at least zero", clearance);
    const number: number = turnOf(coordinates, numberOf, coordinate, `${cp}.coordinate`, collector);
    return number < 0 ? -1 : coordinates[number]!.link;
  });
  turned.forEach((link, index): void => {
    const before: number | undefined = turned[index - 1];
    if (
      link >= 0 && before !== undefined && before >= 0 && links[link]!.parent !== before
    )
      collector.push(
        "type",
        `${path}.chain[${index}].coordinate`,
        `the link "${links[link]!.id}" does not hang on "${links[before]!.id}", the one before it`,
        chain[index]!.coordinate,
      );
  });
  const first: number = turned[0] ?? -1;
  const carrier: number = first < 0 ? -1 : links[first]!.parent;
  points.forEach(({ links: ids, weights }, index): void => {
    const pp: string = `${path}.points[${index}]`;
    ids.forEach((id, k): void => {
      const link: number = linkIndex.get(id) ?? -1;
      const rides: boolean = link === carrier || (link >= first && link <= (links[first]?.last ?? -1));
      if (link < 0 || (first >= 0 && !rides))
        collector.push("type", `${pp}.links[${k}]`, `"${id}" neither carries the floor nor hangs on its chain`, id);
    });
    if (
      weights.length !== ids.length ||
      weights.some((weight) => weight < 0) ||
      weights.every((weight) => weight === 0)
    )
      collector.push(
        "range",
        `${pp}.weights`,
        "a point needs one weight at least zero for each link and a positive sum",
        weights,
      );
  });
}

function validatePlane(
  { normal, relief }: IAutoMovieSkinFloor.IPlane,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (AutoMovieGeometryVector3.dot(normal, normal) === 0)
    collector.push("range", `${path}.normal`, "a plane needs a normal with a length", normal);
  if (!relief) return;
  const { along, step, columns, heights }: IAutoMovieSkinFloor.IRelief = relief;
  const across = AutoMovieGeometryVector3.cross(normal, along);
  if (AutoMovieGeometryVector3.dot(across, across) === 0)
    collector.push("range", `${path}.relief.along`, "a relief's direction must have a part along its plane", along);
  if (step <= 0)
    collector.push("range", `${path}.relief.step`, "a relief's step must be metres above zero", step);
  if (
    columns < 2 ||
    heights.length < 2 * columns ||
    heights.length % columns !== 0
  )
    collector.push(
      "range",
      `${path}.relief.heights`,
      "a relief needs two columns or more and two full rows or more",
      heights.length,
    );
}

/** Number of a turning axis, or -1 after telling that the name is none. */
function turnOf(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  numberOf: (name: IAutoMovieRigCoordinate) => number,
  name: IAutoMovieRigCoordinate,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): number {
  const number: number = numberOf(name);
  if (number < 0) tellRigCoordinate(name, path, collector);
  else if (coordinates[number]!.motion !== "turn") {
    collector.push(
      "type",
      path,
      `a coordinate of "${name.of}" is not a turning axis of a joint`,
      name,
    );
    return -1;
  }
  return number;
}

function isRead(
  readingAxes: ReadonlyMap<string, { readonly count: number; readonly names: ReadonlySet<string> }>,
  { of, axis }: IAutoMovieRigCoordinate,
): boolean {
  const entry = readingAxes.get(of);
  if (!entry) return false;
  return axis === undefined ? entry.count === 1 : entry.names.has(axis);
}
