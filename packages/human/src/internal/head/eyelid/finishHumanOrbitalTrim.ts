import {
  AutoMovieGeometrySolidTrim,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionTrim,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { humanEyelidProfilePrepareProfile } from "../eyelid-profile/humanEyelidProfilePrepareProfile";
import { HUMAN_EYELID_SAMPLES } from "./HUMAN_EYELID_SAMPLES";
import { HUMAN_EYELID_SURFACE_ROWS } from "./HUMAN_EYELID_SURFACE_ROWS";
import { appendHumanOrbitalPocket } from "./appendHumanOrbitalPocket";
import { supportHumanOrbitalBand } from "./supportHumanOrbitalBand";

/** Weld each band to its retained host boundary, preserving original chart ownership. */
export function finishHumanOrbitalTrim(
  result: IAutoMovieConstructionRealization.IRealization,
  openings: IAutoMovieHumanEyelid.IOpenings,
  onMargin?: (owner: string, anterior: number, posterior: number) => void,
): IAutoMovieConstructionRealization.IMesh {
  if (result.diagnostics.length !== 0)
    throw new Error("Cannot attach eyelids to a rejected host");
  const { face, height, lids } = openings;
  const trims: IAutoMovieConstructionTrim[] = [];
  let root: IAutoMovieConstructionNode = openings.construction.root;
  for (let i: number = lids.length - 1; i >= 0; i--) {
    if (
      root.type !== "trim" ||
      root.name !== lids[i]!.name ||
      root.face !== face
    )
      throw new Error("Lid construction no longer matches the prepared cuts");
    trims.unshift(root);
    root = root.host;
  }
  const host = result.surfaces.find((surface) => surface.name === face);
  const wall = result.body.faces.find((item) => item.chain === face);
  if (host === undefined || wall === undefined)
    throw new Error("Missing orbital wall");
  const { mesh } = result;
  const owners = mesh.owners.slice();
  const positions = mesh.positions.slice();
  const indices = mesh.indices.slice();
  const coordinates = mesh.coordinates.slice();
  const hostId: number = owners.indexOf(face);
  // Publication point IDs name original chart samples. The realized mesh
  // interleaves extra blend vertices, so use the exact source chart key.
  const lookup = new Map<number, Map<number, number>>();
  for (let i: number = 0; i < coordinates.length; i += 3) {
    if (coordinates[i] !== hostId) continue;
    const station: number = coordinates[i + 1]!;
    let level = lookup.get(station);
    if (level === undefined) {
      level = new Map();
      lookup.set(station, level);
    }
    level.set(coordinates[i + 2]!, i / 3);
  }
  for (const [i, lid] of lids.entries()) {
    const trim = trims[i]!;
    const ring = wall.cycles.find(({ chart }) =>
      chart.length === lid.columns.length && trim.guesses.every((
        { station, phase },
        j,
      ) => {
        const point = chart[j * AutoMovieGeometrySolidTrim.DENSITY];
        return point !== undefined && same(point[0], station * 1000) && same(point[1], phase);
      }),
    );
    if (ring === undefined)
      throw new Error(`Missing orbital boundary ${lid.name}`);
    const profile = humanEyelidProfilePrepareProfile(lid.globe, "contact");
    const vertices: number[] = [];
    const columns = ring.chart.map(([u, v], k): AutoMovieVector3Tuple[] => {
      const vertex = lookup.get(u)?.get(v);
      if (vertex === undefined)
        throw new Error(`Missing shared vertex on ${lid.name}`);
      if (k % AutoMovieGeometrySolidTrim.DENSITY === 0) {
        const knot = trim.landmarks[k / AutoMovieGeometrySolidTrim.DENSITY]!;
        if (!same(positions[3 * vertex]!, knot.x) || !same(positions[3 * vertex + 1]!, knot.y)
          || !same(positions[3 * vertex + 2]!, knot.z))
          throw new Error("Lid and realized head have different original surfaces");
      }
      vertices.push(vertex);
      const p: AutoMovieVector3Tuple = [
        positions[3 * vertex]! * 1000,
        positions[3 * vertex + 1]! * 1000,
        positions[3 * vertex + 2]! * 1000,
      ];
      const sample = lid.columns[k]!;
      const d = V.sub(p, sample.contact);
      const band: number = Math.hypot(d[1], d[2]);
      const jet = host.jet(u, v);
      if (!jet.success || !(band > 0))
        throw new Error(`No tangent on ${lid.name}`);
      // The head chart station is world height. Follow the projected
      // column across the original surface with its exact first jet.
      const du = jet.value.u;
      const dv = jet.value.v;
      const s: number = d[1] / du[1];
      const t: number = (d[2] - s * du[2]) / dv[2];
      const slope: number = (du[0] * s + dv[0] * t) / band;
      // Detects division overflow when du[1], dv[2], or band is degenerate.
      if (Math.abs(slope) === Infinity)
        throw new Error(`Singular ocular chart on ${lid.name}`);
      const skin = { x: p[0] - lid.globe.centre[0], k: slope };
      return [p, ...profile({ ...sample, outward: [0, d[1] / band, d[2] / band] }, band, skin)];
    });
    supportHumanOrbitalBand(
      lid.globe,
      columns,
      HUMAN_EYELID_SURFACE_ROWS.length,
    );
    const centre: AutoMovieVector3Tuple = [
      lid.globe.centre[0],
      height,
      lid.globe.centre[2],
    ];
    // Keep the reference meridian pitch even on a coarser margin. A
    // long chord behind the contact can otherwise intersect the globe.
    const pitch: number = AutoMovieGeometrySolidTrim.DENSITY;
    const steps: number = Math.max(
      4 * Math.ceil(HUMAN_EYELID_SAMPLES / (4 * pitch)),
      ring.chart.length / pitch,
    );
    const contact: number = columns[0]!.length - 1;
    const tip = appendHumanOrbitalPocket(lid, centre, columns, steps);
    const owner: number = owners.push(lid.name) - 1;
    // A shared station for each ring preserves correspondence around
    // the pocket. Measure its advance by mean meridian length in mm.
    // The construction chart needs a finite angle at the common pole
    // because the prepared skin indexes and wraps all owner phases.
    const end: number = columns[0]!.length;
    const stations: number[] = [0];
    for (let row: number = 1; row <= end; row++) {
      let total: number = 0;
      for (const column of columns)
        total += V.distance(column[row - 1]!, row === end ? tip : column[row]!);
      stations.push(stations[row - 1]! + total / columns.length);
    }
    // The second of the four quadratic round-over samples lies at t = 1/2.
    // Store its station and the actual last point before the pocket starts.
    onMargin?.(
      lid.name,
      stations[HUMAN_EYELID_SURFACE_ROWS.length + 2]!,
      stations[contact]!,
    );
    const pole: number = positions.length / 3;
    positions.push(tip[0] / 1000, tip[1] / 1000, tip[2] / 1000);
    coordinates.push(owner, stations[end]!, 0);
    const strips = columns.map((column, k): number[] => {
      const strip: number[] = [vertices[k]!];
      for (let row: number = 1; row < column.length; row++) {
        const point = column[row]!;
        strip.push(positions.length / 3);
        positions.push(point[0] / 1000, point[1] / 1000, point[2] / 1000);
        coordinates.push(owner, stations[row]!, lid.columns[k]!.phase);
      }
      return strip;
    });
    for (const [k, a] of strips.entries()) {
      const b = strips[(k + 1) % strips.length]!;
      for (let j: number = 0; j + 1 < a.length; j++)
        indices.push(b[j]!, a[j]!, a[j + 1]!, b[j]!, a[j + 1]!, b[j + 1]!);
      indices.push(b.at(-1)!, a.at(-1)!, pole);
    }
  }
  return { owners, positions, indices, coordinates };
}

// Allow roundoff from the mm/metre conversion and knot evaluation only.
function same(a: number, b: number): boolean {
  return Math.abs(a - b) <=
    32 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}
