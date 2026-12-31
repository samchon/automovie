import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_SOURCE_HEIGHT } from "./HUMAN_HAIR_SOURCE_HEIGHT";
import type { IHumanHairShell } from "./IHumanHairShell";

/**
 * Tabulate the skin that hair lies on.
 *
 * A table of 160 azimuths and
 * 96 elevations holds the outermost skin, ears included. A spread of the
 * highest cells bridges the hollows around the ear's rim, so hair passes over
 * the ear. Below the jaw the skull's own lowest ring clears the neck to the
 * side, down to the base of this neck. A neck that is wider than that ring clears
 * the hair by its own girth. The heights of the source's one head are taken as shares
 * of this one's.
 *
 * Each cell casts one ray at the surface, and one that leaves through the open
 * neck takes the distance of the cell above it.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the field round its scalp,
 *   ported. It fills the cells from triangles and ends the table 0.135 m under the eyes, the
 *   neck of its one head
 *
 * @param cranium Head the hair lies on.
 */
export function prepareHumanHairShell(
  cranium: Pick<IHumanHairCranium, "centre" | "girth" | "height" | "neck" | "radius">,
): IHumanHairShell {
  const base: number = cranium.neck - cranium.centre[1];
  const scale: number = cranium.height / HUMAN_HAIR_SOURCE_HEIGHT;
  const throat: number = scale * THROAT;
  // The girth of the neck from its base up to where the ring takes hold.
  const girths: Float64Array = Float64Array.from({ length: TURNS * STOREYS }, (
    _: unknown,
    i: number,
  ): number =>
    cranium.girth(
      base + (throat - base) * Math.floor(i / TURNS) / (STOREYS - 1), 2 * Math.PI * (i % TURNS + 0.5) / TURNS,
    ) ?? 0);
  const cells: Float64Array = new Float64Array(TURNS * TIERS);
  for (let tier: number = TIERS - 1; tier >= 0; --tier)
    for (let turn: number = 0; turn < TURNS; ++turn) {
      // The rim of an ear is thinner than a cell, so there a cell takes its highest ninth.
      const rays: number = measureRim(tier, turn) < 1 ? 3 : 1;
      let reach: number = -Infinity;
      for (let ray: number = 0; ray < rays * rays; ++ray) {
        const elevation: number = Math.PI *
          ((tier +
          (Math.floor(ray / rays) +
          0.5) / rays) / TIERS -
          0.5);
        const azimuth: number = 2 * Math.PI * (turn +
          (ray % rays +
          0.5) / rays) /
          TURNS;
        const level: number = AutoMovieGeometryMath.cos(elevation);
        reach = Math.max(
          reach,
          cranium.radius([
            level * AutoMovieGeometryMath.cos(azimuth),
            AutoMovieGeometryMath.sin(elevation),
            level * AutoMovieGeometryMath.sin(azimuth),
          ]) ?? -Infinity,
        );
      }
      cells[TURNS * tier +
        turn] =
        reach === -Infinity ? cells[TURNS * Math.min(TIERS - 1, tier + 1) + turn]! : reach;
    }
  const table: Float64Array = cells.slice();
  for (let tier: number = 1; tier < TIERS - 1; ++tier)
    for (let turn: number = 0; turn < TURNS; ++turn) {
      const at: number = TURNS * tier + turn;
      const rim: number = measureRim(tier, turn);
      const spread: number = rim < 1 ? 3 : 1;
      for (let down: number = -spread; down <= spread; ++down)
        for (let across: number = -spread; across <= spread; ++across) {
          const row: number = Math.min(TIERS - 1, Math.max(0, tier + down));
          const near: number = cells[TURNS * row +
            (turn +
            across +
            TURNS) % TURNS]!;
          table[at] =
            Math.max(table[at]!, near - UNIT * Math.max(Math.abs(down), Math.abs(across)));
        }
      const rimLift: number = Math.max(0, 1 - rim * rim);
      table[at]! += 5 * UNIT * rimLift * rimLift + 0.00025 * scale;
    }

  function read(latitude: number, azimuth: number): number {
    const row: number = Math.min(
      TIERS - 1,
      Math.max(0, TIERS * (latitude / Math.PI + 0.5) - 0.5),
    );
    const column: number = TURNS * (azimuth / (2 * Math.PI) + 1) - 0.5;
    const r: number = Math.min(TIERS - 2, Math.floor(row));
    const c: number = Math.floor(column);
    const v: number = row - r;
    const u: number = column - c;
    const left: number = c % TURNS;
    const right: number = (c + 1) % TURNS;
    const low: number = TURNS * r;
    const high: number = low + TURNS;
    return (1 - v) * ((1 - u) * table[low + left]! + u * table[low + right]!) +
      v * ((1 - u) * table[high + left]! + u * table[high + right]!);
  }

  /** Girth of the neck at a height, between the four nearest rays. */
  function wrap(height: number, azimuth: number): number {
    const row: number = Math.min(
      STOREYS - 1,
      Math.max(0, (STOREYS - 1) * (height - base) / (throat - base)),
    );
    const column: number = TURNS * (azimuth / (2 * Math.PI) + 1) - 0.5;
    const r: number = Math.min(STOREYS - 2, Math.floor(row));
    const c: number = Math.floor(column);
    const u: number = column - c;
    const at = (storey: number): number => (1 -
      u) * girths[TURNS * storey +
      c % TURNS]! +
      u * girths[TURNS * storey + (c + 1) % TURNS]!;
    return at(r) + (row - r) * (at(r + 1) - at(r));
  }

  return {
    base,
    radius: (x: number, y: number, z: number): number =>
      read(
        AutoMovieGeometryMath.atan2(y, AutoMovieGeometryMath.hypot(x, z)),
        AutoMovieGeometryMath.atan2(z, x),
      ),
    clear(points: Float64Array, at: number, margin: number): void {
      const x: number = points[at]!;
      const y: number = points[at + 1]!;
      const z: number = points[at + 2]!;
      const length: number = AutoMovieGeometryMath.hypot(x, y, z);
      if (y < base || length > 0.2 * scale || length < 1e-6) return;
      const horizontal: number = AutoMovieGeometryMath.hypot(x, z);
      const neck: number = y < throat && horizontal > 1e-4
        ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.041, 0.067, -y / scale) * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.3, 0.7, x / horizontal) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.114, -0.084, y / scale))
        : 0;
      const azimuth: number = AutoMovieGeometryMath.atan2(z, x);
      const latitude: number = AutoMovieGeometryMath.atan2(y, horizontal);
      const skin: number = read(latitude + neck * Math.max(0, NECK - latitude), azimuth);
      const radial: number = (1 - neck) * Math.max(0, (skin + margin) / length - 1);
      // Clear horizontally to the shell's exact chord radius at the post-radial height yNew
      // so a single clear() across the lower-ear/jaw transition never leaves a point inside.
      const reach: number = skin + margin;
      const yNew: number = y * (1 + radial);
      const chord: number = Math.sqrt(Math.max(0, reach * reach - yNew * yNew));
      const neckReach = neck === 0 ? 0 : Math.max(skin * COS_NECK, wrap(y, azimuth)) + margin;
      const side: number = neck === 0
        ? 0
        : AutoMovieGeometryUnitStepOperations.smoothstepBetween(base, base + 0.014 * scale, y) * Math.max(
            Math.max(0, chord / horizontal - (1 + radial)),
            neck * Math.max(0, neckReach / horizontal - 1),
          );
      points[at] = x * (1 + radial + side);
      points[at + 1] = y * (1 + radial);
      points[at + 2] = z * (1 + radial + side);
    },
  };
}

/** Distance of a cell from the middle of the nearer ear, one at the end of the zone it takes. */
function measureRim(tier: number, turn: number): number {
  const half: number = Math.PI * (1 - Math.abs(2 * (turn + 0.5) / TURNS - 1));
  return AutoMovieGeometryMath.hypot(
    (half - Math.PI / 2) / 0.43,
    ((tier + 0.5) / TIERS - 0.47) * 5.5,
  );
}

const TURNS: number = 160;

const TIERS: number = 96;

/** Heights at which the girth of the neck is read, 5 mm apart or closer. */
const STOREYS: number = 32;

/** Height over the centre under which hair clears the neck of the source's head to the side, metres. */
const THROAT: number = -0.041;

/** Step of the source's table, 0.2 m in 255 parts. A bridge falls by one per cell. */
const UNIT: number = 0.2 / 255;

/** Elevation of the skull's lowest whole ring, radians. */
const NECK: number = -0.91;

/** Cosine of the lowest whole cranial ring elevation. */
const COS_NECK: number = AutoMovieGeometryMath.cos(NECK);
