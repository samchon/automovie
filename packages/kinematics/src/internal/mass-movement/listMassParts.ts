import { AutoMovieGeometryPhysicalMassPropertiesOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import type { IMassPart } from "./IMassPart";
import { MASS_READING } from "./MASS_READING";
import { declaredMasses } from "./declaredMasses";
import { foldRigidMasses } from "./foldRigidMasses";
import { refuseMass } from "./refuseMass";

/**
 * Prepare the links that weigh something, each with its principal axes.
 *
 * A vessel can gain or lose a part as it fills. Keep its place among the
 * constant parts so the order of summation stays the order of the bodies.
 *
 * @param interval Seconds to which every reading belongs. Links that stay fixed to each other throughout it make one part.
 *   Absent, each link makes its own.
 */
export function listMassParts(
  staging: IAutoMovieResolvedStaging,
  bodies: Int32Array,
  pieces: readonly IAutoMovieResolvedPieces[],
  centresOnly = false,
  weighted?: Map<number, Int32Array | null>,
  interval?: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<(start: number) => Weigh> {
  const fixed: IMassPart[] = [];
  const vessels: IVessel[] = [];
  for (const body of bodies) {
    const { id, rig } = staging.bodies[body]!;
    const declared: readonly IAutoMovieRigMass[] | string = declaredMasses(rig);
    if (typeof declared === "string")
      return refuseMass(MASS_READING, "missing", body, `The mass of ${declared}`, `The rig of ${id} does not state what ${declared} weighs, so nobody can tell whether ${id} stays on its contacts.`, `State the mass of ${declared}, 0 kilograms when it has none.`);
    const hasContents: boolean = rig.rig.links.some((
      { contents }: IAutoMovieRigLink,
    ): number | undefined => contents?.length);
    const masses: readonly IAutoMovieRigMass[] = hasContents || !interval
      ? declared
      : foldRigidMasses(staging.bodies[body]!, body, pieces.filter((one) => one.body === body), interval, declared, centresOnly);
    if (weighted !== undefined) {
      const needed: Set<number> = new Set([0]);
      for (let link: number = 1; link < masses.length; ++link)
        if (masses[link]!.mass > 0) needed.add(link);
      if (hasContents) {
        const byId: Map<string, number> = new Map();
        for (let link: number = 0; link < rig.links.length; ++link)
          byId.set(rig.links[link]!.id, link);
        for (const rawLink of rig.rig.links) {
          if (rawLink.contents?.length) {
            const resolved: number | undefined = byId.get(rawLink.id);
            if (resolved !== undefined) needed.add(resolved);
          }
        }
      }
      if (needed.size < rig.links.length)
        weighted.set(body, Int32Array.from(Array.from(needed).sort((a, b) => a - b)));
    }
    if (hasContents)
      vessels.push({ body, rig, masses, before: fixed.length });
    else append(fixed, body, masses, centresOnly);
  }
  // A release persists. Record the earliest cut through each link or an
  // ancestor once, even when later placements repeat the same release.
  const until: Map<number, Float64Array> = new Map<number, Float64Array>();
  for (const { body, interval, parted } of pieces) {
    if (!parted?.length || !bodies.includes(body)) continue;
    const { links }: IAutoMovieResolvedRig = staging.bodies[body]!.rig;
    let ends: Float64Array | undefined = until.get(body);
    if (!ends) {
      ends = new Float64Array(links.length).fill(Infinity);
      until.set(body, ends);
    }
    for (const { link, place } of parted)
      ends[link] =
        Math.min(ends[link]!, Math.max(interval.start, place.times[0]!));
  }
  for (const [body, ends] of until) {
    const { links }: IAutoMovieResolvedRig = staging.bodies[body]!.rig;
    for (let link: number = 1; link < links.length; ++link)
      ends[link] = Math.min(ends[link]!, ends[links[link]!.parent]!);
  }
  function remaining(parts: readonly IMassPart[], start: number): Parts {
    return finish(until.size ? parts.filter((
      { body, link }: IMassPart,
    ): boolean =>
      start < (until.get(body)?.[link] ?? Infinity),
    ) : parts);
  }
  if (!vessels.length) {
    // The two endpoints of a step can be reused only with the very same
    // list of masses. A cut changes that list at a part boundary.
    const whole: Parts = finish(fixed);
    return {
      success: true,
      value: (start: number): Weigh => {
        const listed: Parts = until.size ? remaining(fixed, start) : whole;
        return (): Parts => listed;
      },
    };
  }
  function read(start: number): Weigh {
    return (valuesOf: Values): Parts => {
      const parts: IMassPart[] = [];
      let copied: number = 0;
      for (const { body, rig, masses, before } of vessels) {
        while (copied < before) parts.push(fixed[copied++]!);
        let values: ArrayLike<number> | undefined;
        append(
          parts,
          body,
          AutoMoviePhysicsContentsWeighing.weigh({
            rig,
            masses,
            read: (coordinate: number): number => (values ??= valuesOf(body))[coordinate]!,
          }),
          centresOnly,
        );
      }
      while (copied < fixed.length) parts.push(fixed[copied++]!);
      return remaining(parts, start);
    };
  }
  return { success: true, value: read };
}
type Parts = IAutoMovieStagingResult<readonly IMassPart[]>;
type Values = (body: number) => ArrayLike<number>;

type Weigh = (valuesOf: Values) => Parts;

interface IVessel {
  readonly body: number;
  readonly rig: IAutoMovieResolvedRig;
  readonly masses: readonly IAutoMovieRigMass[];
  /** Number of constant parts before this body. */
  readonly before: number;
}

/** The sum along an axis is half the trace of the inertia tensor less the moment about it. */
function append(
  parts: IMassPart[],
  body: number,
  masses: readonly IAutoMovieRigMass[],
  centresOnly: boolean,
): void {
  for (const [link, one] of masses.entries()) {
    const { mass, centre } = one;
    if (mass === 0) continue;
    if (centresOnly) {
      parts.push({
        body, link, mass,
        at: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        spread: { x: 0, y: 0, z: 0 },
      });
      continue;
    }
    const { moments: { x, y, z }, products } = one;
    const turned: IAutoMoviePrincipalTensorFrame | null = x + y + z > 0
      ? AutoMovieGeometryPhysicalMassPropertiesOperations.physicalPrincipalAxes(
          [
            [x, products.z, products.y],
            [products.z, y, products.x],
            [products.y, products.x, z],
          ],
        )
      : null;
    const half: number = (x + y + z) / 2;
    parts.push({
      body,
      link,
      mass,
      at: {
        position: centre,
        rotation: turned?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
      },
      spread: turned
        ? {
            x: half - turned.moments.x,
            y: half - turned.moments.y,
            z: half - turned.moments.z,
          }
        : { x: 0, y: 0, z: 0 },
    });
  }
}

function finish(parts: readonly IMassPart[]): Parts {
  if (!parts.length)
    return refuseMass(MASS_READING, "missing", 0, "Bodies that weigh more than 0 kilograms", "Nothing among the bodies has a mass, and a mass of 0 cannot tip over.", "State the mass of at least one link.");
  return { success: true, value: parts };
}
