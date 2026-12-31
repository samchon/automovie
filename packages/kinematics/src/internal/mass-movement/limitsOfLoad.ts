import {
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance } from "@automovie/physics";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassLoad } from "./IMassLoad";
import { clearTwist } from "./clearTwist";
import { exceedsTwist } from "./exceedsTwist";
import { widestPair } from "./widestPair";

/**
 * Name what contacts would have to give so that they bear a load that no place of the mass lets them bear.
 *
 * Contacts that press along one direction give no force against it but their pull, and across it at most
 * their friction times what presses. Where both would do, the load turns about that direction by more
 * than friction can hold, and the least coefficient that could is told: no corners as far apart as
 * the farthest two give more than that length over the root of 3 for each newton (Jung, 1901).
 *
 * @param load What is asked, with its moment about `centre`.
 * @param addressOf Statement of a relation. Given, a limit names the contacts that set it.
 * @returns The one limit that is passed, with what is asked of it. Empty where the contacts press along
 *   several directions, because no single number says there what is missing.
 */
export function limitsOfLoad(
  { force, moment, rounding }: IMassLoad,
  centre: IAutoMovieVector3,
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  { body, part }: Pick<IAutoMovieStagingOpponentLimit, "body" | "part">,
  addressOf?: (relation: number) => IAutoMovieStagingAddress | undefined,
): readonly IAutoMovieStagingOpponentLimit[] {
  const normal: IAutoMovieVector3 | null | undefined = contacts[0]?.normal;
  if (
    !normal ||
    contacts.some((one) => !one.normal ||
      one.normal.x !== normal.x || one.normal.y !== normal.y || one.normal.z !== normal.z)
  )
    return [];
  const addresses = (
    named: readonly AutoMovieKinematicsMassSupport.IContact[],
  ): readonly IAutoMovieStagingAddress[] =>
    Array.from(new Set(named.map((one) => one.relation)))
      .map((relation) => addressOf!(relation))
      .filter((address) => address !== undefined);
  const limit = (
    field: string,
    value: number,
    asked: number | null,
    unit: "N" | "N*m" | "1",
    setting: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts,
  ): readonly IAutoMovieStagingOpponentLimit[] => {
    // A contact whose pull nobody states is counted as bare, which is not a bound that it declared.
    const silent = field === "pull" ? setting.filter((one) => one.pull === null) : [];
    return [
      {
        type: "limit",
        body,
        part,
        field,
        limit: { value, unit },
        ...(asked !== null && { asked: { value: asked, unit } }),
        ...(addressOf && { contacts: addresses(setting) }),
        ...(addressOf && silent.length > 0 && { unstated: addresses(silent) }),
      },
    ];
  };

  const push: number = AutoMovieGeometryVector3.dot(force, normal);
  let pull = 0;
  let most = 0;
  let friction = 0;
  for (const one of contacts) {
    pull += one.pull ?? 0;
    most += one.most ?? Infinity;
    const grip = one.slides?.friction ?? one.friction;
    if (grip === null) return [];
    friction = Math.max(friction, grip);
  }
  if (-push > pull)
    return exceedsLoad(force, normal, contacts, friction, "pull") ? limit("pull", pull, -push, "N") : [];
  if (push > most)
    return exceedsLoad(force, normal, contacts, friction, "load") ? limit("load", most, push, "N") : [];
  const room = push + pull;
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(force, normal, -push);
  const shear = AutoMovieGeometryVector3.length(across);
  if (friction < Infinity && room !== Infinity && shear > friction * room) {
    if (!exceedsLoad(force, normal, contacts, friction, "friction")) return [];
    // The friction ratio can overflow at vanishing pressure.
    const ratio = room === 0 ? null : shear / room;
    return limit("friction", friction, ratio === Infinity ? null : ratio, "1");
  }

  const corners = contacts.flatMap((one) => one.corners);
  if (!corners.length) return [];
  // Tangential reactions at different heights can also move the centre
  // of pressure. Their moments require the complete contact solve.
  if (shear > 0 && corners.some((corner) => AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.subtract(corner, corners[0]!)) !== 0)) return [];
  const wide = widestPair(corners, AutoMovieGeometryVector3.distance);
  const separated = (): boolean =>
    exceedsTwist({ force, moment }, contacts, normal, corners, friction, wide === 0);
  if (!wide) {
    // Moving the centre changes the moment by an arm crossed with the
    // force. Only the component along the force survives every such move.
    const spin = force.x === 0 && force.y === 0 && force.z === 0
      ? AutoMovieGeometryVector3.length(moment)
      : AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.normalize(force), moment);
    const twist = Math.abs(clearTwist(
      spin,
      rounding,
      AutoMovieGeometryVector3.distance(corners[0]!, centre),
    ));
    return twist > 0 && separated() ? limit("moment", 0, twist === Infinity ? null : twist, "N*m") : [];
  }
  // The centre of pressure need not be inside the hull under tension.
  // Only a pure couple has a known bound there without a separate solve.
  if (pull > 0 || push === 0) {
    if (shear > 0 || room === Infinity) return [];
    const turn = Math.abs(AutoMovieGeometryVector3.dot(normal, moment));
    if (turn === 0 || friction === Infinity) return [];
    if (room === 0) return separated() ? limit("friction", friction, null, "1") : [];
    // The moment per unit of compression can overflow.
    const needed = turn * Math.sqrt(3) / (room * wide);
    return needed > friction && separated()
      ? limit("friction", friction, needed === Infinity ? null : needed, "1")
      : [];
  }
  const height: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(centre, corners[0]!), normal);
  const away: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(normal, moment), -1 / push),
    across,
    height / push,
  );
  const twist: number = Math.abs(
    AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(away, across))),
  );
  // The moment per unit of compression can overflow.
  const asked: number = (twist * Math.sqrt(3)) / (push * wide);
  if (asked > friction && asked !== Infinity && separated())
    return limit("friction", friction, asked, "1");

  // The whole may bear the load while one patch cannot bear its own part of it. Friction moves the
  // resultant only between corners at different heights, so those are left to the complete solve.
  if (!contacts.some((one) => one.most !== null && one.most < push)) return [];
  if (corners.some((corner) => AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.subtract(corner, corners[0]!)) !== 0))
    return [];
  const over = AutoMoviePhysicsBalance.findOverloadedPatch({
    normal,
    patches: contacts.map((one) => ({ corners: one.corners, most: one.most ?? Infinity })),
    force: push,
    centre: AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.addScaled(centre, normal, -height), away),
  });
  if (!over || clearTwist(over.excess, rounding, AutoMovieGeometryVector3.distance(corners[0]!, centre)) === 0)
    return [];
  const one = contacts[over.patch]!;
  return limit("load", one.most!, over.least, "N", [one]);
}

/**
 * Bound the tangential force and all the pressure that could oppose it.
 * With distinct normals a second contact can supply a transverse force
 * even at zero friction, so the caller leaves that case to the full solve.
 */
function exceedsLoad(
  force: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  friction: number,
  field: "load" | "pull" | "friction",
): boolean {
  const { pointOutwardInterval: point, multiplyOutwardIntervals: times, addOutwardIntervals: add } = AutoMovieGeometryOutwardIntervalOperations;
  const axes = ["x", "y", "z"] as const;
  try {
    let pressure: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval = point(0);
    for (const axis of axes)
      pressure = add(pressure, times(point(force[axis]), point(normal[axis])));
    if (field === "load") {
      let most: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval = point(0);
      for (const contact of contacts) {
        const capacity: number = contact.most ?? Infinity;
        if (capacity === Infinity) return false;
        most = add(most, point(capacity));
      }
      return pressure[0] > most[1];
    }
    for (const { pull } of contacts)
      if (pull) pressure = add(pressure, point(pull));
    if (field === "pull") return pressure[1] < 0;

    // The cross product with a unit normal measures shear directly.
    // It also vanishes when the force is parallel to a rounded normal.
    let least: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval = point(0);
    for (let i: number = 0; i < axes.length; ++i) {
      const a = axes[i]!;
      const b = axes[(i + 1) % axes.length]!;
      const [lo, hi] = add(
        times(point(force[a]), point(normal[b])),
        times(point(-force[b]), point(normal[a])),
      );
      const size: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval = point(Math.max(0, lo, -hi));
      least = add(least, times(size, size));
    }
    const most: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval = times(point(friction), pressure);
    return least[0] > times(most, most)[1];
  } catch {
    // The outward arithmetic overflowed. Keep the full support decision.
    return false;
  }
}
