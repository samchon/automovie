import type {
  IAutoMovieModel,
  IAutoMovieResolvedCoordinate,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigCoordinate,
  IAutoMovieRigJoint,
  IAutoMovieSkinFloor,
  IAutoMovieSkinReading,
  IAutoMovieSkinRig,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import type { INumberedRig } from "../rig-pose/INumberedRig";
import { findRigNumber } from "../rig-pose/findRigNumber";
import { numberRig } from "../rig-pose/numberRig";
import { validateDrivenCurve } from "../shape-validation/validateDrivenCurve";
import { tellRigCoordinate } from "./tellRigCoordinate";
import { validateRigCouplings } from "./validateRigCouplings";
import { validateRigFreedoms } from "./validateRigFreedoms";
import { validateUniqueValues } from "./validateUniqueValues";

/**
 * Check what a drawn model names of its own rig.
 *
 * The links make one tree, the twists, floors and readings name links and coordinates that it has,
 * and so do the weights of the morph targets. A pose leaves a twist or a floor out that names
 * something else, and such a weight reads zero, so each is told here.
 *
 * The axes, ranges and couplings are checked as far as a pose reads them. What a solve of motion
 * asks besides, such as masses, is checked where a motion takes it.
 */
export function validateSkinRig(
  { rig: own, parts }: Pick<IAutoMovieModel, "rig" | "parts">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const at: string = `${path}.rig`;
  const readings: readonly IAutoMovieSkinReading[] = own?.readings ?? [];
  // Two joints that lead to one link can close a ring, which has no order of links.
  const numbered: INumberedRig | null =
    own && validateTree(own.rig, `${at}.rig`, collector) ? numberRig(own.rig) : null;
  if (own && !numbered) return;
  if (own && numbered) {
    validateRigFreedoms(own.rig, numbered.coordinates, `${at}.rig`, collector);
    validateRigCouplings(own.rig, numbered.coordinates, `${at}.rig`, collector);
    validateReadings(own, at, collector);
    validateTwists(own, numbered, at, collector);
    own.floors?.forEach((floor, index): void =>
      validateFloor(floor, numbered, `${at}.floors[${index}]`, collector),
    );
  }

  const coordinates: readonly IAutoMovieResolvedCoordinate[] = numbered?.coordinates ?? [];
  parts.forEach(({ geometry }, part): void => {
    if (geometry.type !== "mesh") return;
    geometry.mesh.targets?.forEach(({ weight }, target): void => {
      if (!weight) return;
      const wp: string = `${path}.parts[${part}].geometry.mesh.targets[${target}].weight`;
      if (weight.factors.length === 0)
        collector.push("type", `${wp}.factors`, "a weight needs at least one factor", weight.factors);
      weight.factors.forEach(({ coordinate, curve }, index): void => {
        const fp: string = `${wp}.factors[${index}]`;
        if (findRigNumber(coordinates, coordinate) < 0 && !isRead(readings, coordinate))
          tellRigCoordinate(coordinate, `${fp}.coordinate`, collector);
        validateDrivenCurve(curve, `${fp}.curve`, collector);
      });
    });
  });
}

/** Whether the links make one tree, in which each is reached one way. */
function validateTree(
  { links, joints = [], channels = [], shares = [] }: IAutoMovieRig,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  validateUniqueValues(
    links.map(({ id }, index) => [id, `${path}.links[${index}].id`]),
    "link",
    collector,
  );
  validateUniqueValues(
    [
      ...joints.map(({ id }, index) => [id, `${path}.joints[${index}].id`] as const),
      ...shares.map(({ id }, index) => [id, `${path}.shares[${index}].id`] as const),
      ...channels.map(({ id }, index) => [id, `${path}.channels[${index}].id`] as const),
    ],
    "joint, share or channel",
    collector,
  );
  const names: ReadonlySet<string> = new Set(links.map(({ id }) => id));
  const behind: Map<string, string[]> = new Map();
  const carried: Set<string> = new Set();
  let single: boolean = true;
  joints.forEach(({ parent, child }, index): void => {
    for (const [end, name] of [["parent", parent], ["child", child]] as const)
      if (!names.has(name))
        collector.push("type", `${path}.joints[${index}].${end}`, `"${name}" is not a link of this rig`, name);
    if (carried.has(child)) {
      single = false;
      collector.push(
        "type",
        `${path}.joints[${index}].child`,
        `another joint leads to the link "${child}" already`,
        child,
      );
    }
    carried.add(child);
    behind.set(parent, [...(behind.get(parent) ?? []), child]);
  });
  const roots: readonly string[] = [...names].filter((id) => !carried.has(id));
  if (roots.length !== 1)
    collector.push(
      "type",
      `${path}.links`,
      `a rig needs exactly one link that no joint leads to, but has ${roots.length}`,
      roots,
    );
  if (!single || roots.length === 0) return false;
  const reached: Set<string> = new Set(roots);
  for (const id of reached) for (const next of behind.get(id) ?? []) reached.add(next);
  links.forEach(({ id }, index): void => {
    if (!reached.has(id))
      collector.push("type", `${path}.links[${index}]`, `the joints do not join the link "${id}" to a root`, id);
  });
  return true;
}

function validateReadings(
  { rig, readings = [] }: IAutoMovieSkinRig,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const taken: Set<string> = new Set(
    [...(rig.joints ?? []), ...(rig.shares ?? []), ...(rig.channels ?? [])].map(({ id }) => id),
  );
  readings.forEach(({ id, joint, axes }, index): void => {
    const rp: string = `${path}.readings[${index}]`;
    if (taken.has(id))
      collector.push("type", `${rp}.id`, `"${id}" names a joint, share, channel or reading already`, id);
    taken.add(id);
    if (!rig.joints?.some((one: IAutoMovieRigJoint) => one.id === joint))
      collector.push("type", `${rp}.joint`, `"${joint}" is not a joint of this rig`, joint);
    if (axes.length < 1 || axes.length > 3)
      collector.push("range", `${rp}.axes`, "a reading has one to three axes", axes.length);
    axes.forEach((axis: IAutoMovieRigAxis, k): void => {
      const ap: string = `${rp}.axes[${k}]`;
      if (axes.findIndex((one) => one.id === axis.id) < k)
        collector.push("type", `${ap}.id`, `the axis "${axis.id}" is named twice`, axis.id);
      if (axis.motion !== "turn")
        collector.push("type", `${ap}.motion`, "a reading reads turns", axis.motion);
      if (V.dot(axis.direction, axis.direction) === 0)
        collector.push("range", `${ap}.direction`, "an axis needs a direction", axis.direction);
    });
  });
}

function validateTwists(
  { rig, twists = [] }: IAutoMovieSkinRig,
  { links, coordinates }: INumberedRig,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const given: ReadonlySet<number> = new Set(
    (rig.couplings ?? []).flatMap((coupling) =>
      "follower" in coupling ? [findRigNumber(coordinates, coupling.follower)] : [],
    ),
  );
  twists.forEach((twist, index): void => {
    const tp: string = `${path}.twists[${index}]`;
    const { parent, end, fraction, carriesEnd } = twist;
    const follower: number = turnOf(coordinates, twist.follower, `${tp}.follower`, collector);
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
      if (name !== null && !links.some(({ id }) => id === name))
        collector.push("type", `${tp}.${end}`, `"${name}" is not a link of this rig`, name);
    }
  });
}

function validateFloor(
  floor: IAutoMovieSkinFloor,
  { links, coordinates }: INumberedRig,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const { ceiling, chain, end, points }: IAutoMovieSkinFloor = floor;
  validatePlane(floor, path, collector);
  if (ceiling) {
    validatePlane(ceiling, `${path}.ceiling`, collector);
    if (!links.some(({ id }) => id === ceiling.link))
      collector.push("type", `${path}.ceiling.link`, `"${ceiling.link}" is not a link of this rig`, ceiling.link);
  }
  if (end.clearance < 0)
    collector.push("range", `${path}.end.clearance`, "clearance must be metres at least zero", end.clearance);
  if (chain.length === 0)
    collector.push("type", `${path}.chain`, "a floor needs at least one turn", chain);
  const turned: readonly number[] = chain.map(({ coordinate, clearance }, index): number => {
    const cp: string = `${path}.chain[${index}]`;
    if (clearance < 0)
      collector.push("range", `${cp}.clearance`, "clearance must be metres at least zero", clearance);
    const number: number = turnOf(coordinates, coordinate, `${cp}.coordinate`, collector);
    return number < 0 ? -1 : coordinates[number]!.link;
  });
  turned.forEach((link, index): void => {
    const before: number | undefined = turned[index - 1];
    if (link >= 0 && before !== undefined && before >= 0 && links[link]!.parent !== before)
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
      const link: number = links.findIndex((one) => one.id === id);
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
  if (V.dot(normal, normal) === 0)
    collector.push("range", `${path}.normal`, "a plane needs a normal with a length", normal);
  if (!relief) return;
  const { along, step, columns, heights }: IAutoMovieSkinFloor.IRelief = relief;
  const across = V.cross(normal, along);
  if (V.dot(across, across) === 0)
    collector.push("range", `${path}.relief.along`, "a relief's direction must have a part along its plane", along);
  if (step <= 0)
    collector.push("range", `${path}.relief.step`, "a relief's step must be metres above zero", step);
  if (columns < 2 || heights.length < 2 * columns || heights.length % columns !== 0)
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
  name: IAutoMovieRigCoordinate,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): number {
  const number: number = findRigNumber(coordinates, name);
  if (number < 0) tellRigCoordinate(name, path, collector);
  else if (coordinates[number]!.motion !== "turn") {
    collector.push("type", path, `a coordinate of "${name.of}" is not a turning axis of a joint`, name);
    return -1;
  }
  return number;
}

function isRead(
  readings: readonly IAutoMovieSkinReading[],
  { of, axis }: IAutoMovieRigCoordinate,
): boolean {
  const axes: readonly IAutoMovieRigAxis[] = readings.find(({ id }) => id === of)?.axes ?? [];
  return axis === undefined ? axes.length === 1 : axes.some(({ id }) => id === axis);
}
