import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IProvenMiss } from "./IProvenMiss";
import { placeOfAsk } from "./placeOfAsk";

/**
 * Find incompatible heights on one rigid link relative to the same plane.
 *
 * Move the plane normal backwards through the allowed rotation vector r.
 * Along exp(-t r) its speed is |r cross normal|, so the angle it travels is
 * bounded by the x,z components alone, even with unrestricted yaw. The two
 * height tolerances are independent. Neither row alone is impossible.
 */
export function proveHeights(
  problem: IPoseProblem,
  groups: ReadonlyMap<number, readonly IPoseRow[]>,
): IProvenMiss[] {
  const result: IProvenMiss[] = [];
  const byLink = new Map<string, ISite[]>();
  for (const [statement, rows] of groups) {
    const y = rows.find((row) => row.part === "y");
    if (statement < 0 || !y || y.implied || !y.ask || y.ask.type !== "hold") continue;
    const place = placeOfAsk(y.ask);
    if (!place || !place.parts.includes("y") || place.b.type !== "fixed" ||
        place.a.type !== "fixed" || place.b.body < 0) continue;
    const { a, b } = place;
    const { position: p, rotation: r } = a.transform;
    const key = [a.body, a.link, p.x, p.y, p.z, r.x, r.y, r.z, r.w, b.body, b.link].join("/");
    const site = { rows, y, place, b };
    const known = byLink.get(key);
    if (known) known.push(site);
    else byLink.set(key, [site]);
  }
  for (const sites of byLink.values()) {
    if (sites.length < 2) continue;
    // One anchor suffices for a certificate. Pick the smallest tilt cone
    // and test every other site against it once, without forming all pairs.
    let anchor: { site: ISite; x: IPoseRow; z: IPoseRow; tilt: number } | undefined;
    for (const site of sites) {
      if (!site.place.turned) continue;
      const x = site.rows.find((row) => row.part === "turnX" && row.ask === site.y.ask && !row.implied);
      const z = site.rows.find((row) => row.part === "turnZ" && row.ask === site.y.ask && !row.implied);
      if (!x || !z || misses(x) || misses(z)) continue;
      const ax = angle(x);
      const az = angle(z);
      const tilt = Math.sqrt(ax * ax + az * az) * (Math.PI / 180) + 1e-12;
      if (tilt < (anchor?.tilt ?? Math.PI / 2)) anchor = { site, x, z, tilt };
    }
    if (!anchor) continue;
    const { site: base, x, z, tilt } = anchor;
    const { multiply, inverse, rotateVector } = AutoMovieGeometryQuaternion;
    const rotation = multiply(base.place.turned!, inverse(base.b.transform.rotation));
    // Alternating series on [0, pi/2]. Stop below cosine and above sine.
    const t = tilt * tilt;
    const t2 = t * t;
    const t3 = t2 * t;
    const t4 = t2 * t2;
    const low = 1 - t / 2 + t2 / 24 - t3 / 720 + t4 / 40320 - t4 * t / 3628800;
    const high = tilt * (1 - t / 6 + t2 / 120 - t3 / 5040 + t4 / 362880);
    for (const other of sites) {
      if (base === other || (!misses(base.y) && !misses(other.y))) continue;
      const from = base.b.transform.position;
      const to = other.b.transform.position;
      const d = rotateVector(rotation, AutoMovieGeometryVector3.subtract(to, from));
      const lower = d.y > 0 ? base : other;
      const upper = d.y > 0 ? other : base;
      const bottom = lower.y.value + lower.y.lower * lower.y.tolerance;
      const top = upper.y.value + upper.y.upper * upper.y.tolerance;
      // Expand both recoveries of the declared height and the rotation
      // at the scale of their inputs before making a strict comparison.
      const rounding = 1e-12 * Math.max(
        1, AutoMovieGeometryVector3.length(from), AutoMovieGeometryVector3.length(to),
        Math.abs(base.y.value), Math.abs(other.y.value), Math.abs(bottom), Math.abs(top),
      );
      const least = Math.abs(d.y) * low - Math.sqrt(d.x * d.x + d.z * d.z) * high -
        (base.place.extent ?? 0) - (other.place.extent ?? 0) - rounding;
      const remains = (least - (top - bottom)) / 2;
      if (remains > Math.max(base.y.tolerance, other.y.tolerance)) {
        const body = problem.props.staging.bodies[base.b.body]!;
        result.push({
          statement: misses(base.y) ? base.y.statement : other.y.statement,
          rows: [base.y, x, z, other.y],
          remains: { value: remains, unit: "m" },
          against: [{
            type: "limit",
            body: body.id,
            part: body.rig.links[base.b.link]!.id,
            field: "height",
            limit: { value: least, unit: "m" },
            asked: { value: top - bottom, unit: "m" },
          }],
          reason: "The two heights on one rigid link cannot both meet the plane within the allowed tilt.",
        });
        break;
      }
    }
  }
  return result;
}

function misses(row: IPoseRow): boolean {
  return row.lower > 1 || row.upper < -1;
}

function angle(row: IPoseRow): number {
  const a = row.value + row.lower * row.tolerance;
  const b = row.value + row.upper * row.tolerance;
  return Math.max(Math.abs(a), Math.abs(b)) + row.tolerance;
}

interface ISite {
  readonly rows: readonly IPoseRow[];
  readonly y: IPoseRow;
  readonly place: IAskedPlace;
  readonly b: IAutoMovieResolvedFrameFixed;
}
