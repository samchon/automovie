import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_SOURCE_HEAD as HEAD } from "./HUMAN_HAIR_SOURCE_HEAD";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { easeHumanHair as ease } from "./easeHumanHair";

/**
 * Hang a bob from a central part over the crown.
 *
 * Ported from `preset`, `style` and `children` in Humanoit's
 * src/hair-studio/curves.js at ab8ca9cf (MIT). 480 guides leave a sagittal part,
 * cross the crown on an ellipsoid to their own bearing and fall to the cut.
 * Every hair follows one of them within a lock of 8 mm. `outsideSkin` in its
 * render.js then lifts all points off the skin, and the taper is that of
 * `sampleFiber` in its strand-detail.js.
 *
 * Two inputs come from the contract. The ends hang to its level, so the
 * source's shorter fringe is left out. A curl winds the contract's helix in
 * place of the source's coil of 13 mm.
 *
 * @param cranium Head that carries the hair.
 * @param shell Skin the hair stays outside.
 * @param count Number of hairs.
 * @param points Points of every hair.
 * @param hem Height of the cut in the figure, metres.
 * @param helix Curl of the hair, null when straight.
 */
export function hangHumanHair(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  shell: IHumanHairShell,
  count: number,
  points: number,
  hem: number,
  helix: IHumanHairHelix | null,
): IHumanHairStrands {
  const { sin, cos, PI }: Math = Math;
  const [cx, cy, cz]: IHumanHairCranium["centre"] = cranium.centre;
  // The figure looks along x and the source along z. Points are kept from the
  // centre of this head, forward, up and to the right.
  const forward: number = cranium.depth / HEAD.depth;
  const upward: number = cranium.height / HEAD.height;
  const sideward: number = cranium.breadth / HEAD.breadth;
  const level: number = HEAD.eyes + (hem - cy) / upward;
  const guides: Float64Array = new Float64Array(3 * points * GUIDES);
  const random: IHumanHairRandom = createHumanHairRandom(20261213);
  const nodes: Float64Array = new Float64Array(3 * NODES);

  for (let i: number = 0; i < GUIDES; ++i) {
    const side: number = i % 2 === 1 ? 1 : -1;
    const u: number = ((i >> 1) + random.next()) / (GUIDES / 2);
    const depth: number = random.next();
    const angle: number = 0.49 + u * (PI - 0.49) + 0.014 * sin(83 * u);
    const end: number = level + 0.044 * random.next();
    const start: number = 1.01 - 1.46 * u;
    const rx: number = side * (0.002 + AutoMovieGeometryMath.pow(depth, 3) * 0.021);
    const ry: number = 1.61 + 0.108 * cos(start);
    const rz: number = 0.01 + 0.101 * sin(start);
    const x: number = side * (0.089 + 0.018 * depth) * sin(angle);
    const z: number = 0.006 + (0.111 + 0.016 * depth) * cos(angle);
    const phase: number = 6 * angle + 0.3 * side + 0.48 * depth;
    nodes.set([rx, ry, rz]);
    let tx: number = rx / 0.089;
    let ty: number = (ry - 1.61) / 0.108;
    let tz: number = (rz - 0.01) / 0.102;
    let norm: number = Math.hypot(tx, ty, tz);
    tx /= norm;
    ty /= norm;
    tz /= norm;
    norm = Math.hypot(sin(angle), 0.035, cos(angle));
    const ex: number = side * sin(angle) / norm;
    const ey: number = 0.035 / norm;
    const ez: number = cos(angle) / norm;
    for (let j: number = 1; j <= CROWN; ++j) {
      const f: number = j / CROWN;
      const g: number = f * f * (2 - f);
      const dx: number = tx + (ex - tx) * g;
      const dy: number = ty + (ey - ty) * g;
      const dz: number = tz + (ez - tz) * g;
      norm = Math.hypot(dx, dy, dz);
      const lift: number = (0.009 + 0.016 * depth) * ease(0, 0.45, f) + 0.013 * sin(PI * f);
      nodes.set([
        (0.082 + lift) * dx / norm, 1.61 + (0.109 + lift) * dy / norm, 0.007 + (0.101 + lift) * dz / norm,
      ], 3 * j);
    }
    // Arc of a coil over the length that falls.
    const winding: number = helix === null ? 7 : 2 * PI * Math.max(0, 1.614 - end) * upward / helix.pitch;
    const amplitude: number = helix === null ? 0.0015 : helix.radius;
    for (let j: number = 1; j <= FALL; ++j) {
      const f: number = j / FALL;
      const t: number = phase + (helix === null ? winding * f : 0);
      const fall: number = ease(0, 0.42, f);
      const sweep: number = 0.024 * fall * (1 - u);
      const wind: number = helix === null ? amplitude * fall : 0;
      nodes.set([
        x + side * (sweep + 0.006 * sin(PI * f) - 0.009 * AutoMovieGeometryMath.pow(f, 5)) + wind * sin(t),
        1.614 + (end - 1.614) * f,
        z - 0.022 * fall * Math.max(0, 1 - 3 * u) - 0.025 * fall * Math.max(0, u - 0.4) + wind * cos(t),
      ], 3 * (CROWN + j));
    }
    // To this head, by its own measurements.
    for (let j: number = 0; j < nodes.length; j += 3) {
      const across: number = nodes[j]!;
      nodes[j] = forward * (nodes[j + 2]! - HEAD.middle);
      nodes[j + 1] = upward * (nodes[j + 1]! - HEAD.eyes);
      nodes[j + 2] = sideward * across;
    }
    const into: number = 3 * points * i;
    sampleEvenly(nodes, guides, into, points);
    // `style` moves the root onto the skin and fades the shift along the hair.
    const px: number = guides[into]!;
    const py: number = guides[into + 1]!;
    const pz: number = guides[into + 2]!;
    const shift: number = shell.radius(px, py, pz) / Math.hypot(px, py, pz) - 1;
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const at: number = into + 3 * k;
      const anchor: number = shift * (1 - ease(0, 0.29, t));
      guides[at]! += anchor * px;
      guides[at + 1]! += anchor * py;
      guides[at + 2]! += anchor * pz;
      if (helix === null) continue;
      // More turns than the nodes above can carry are wound on the samples.
      const f: number = Math.max(0, 0.012 - guides[at + 1]!) / Math.max(1e-6, 0.012 - (hem - cy));
      const turn: number = phase + winding * f;
      const wind: number = amplitude * ease(0, 0.42, f);
      guides[at]! += wind * cos(turn);
      guides[at + 2]! += wind * sin(turn);
    }
  }

  const positions: Float64Array = new Float64Array(3 * points * count);
  const radii: Float32Array = new Float32Array(points * count);
  const tones: Float32Array = new Float32Array(count);
  const keys: Uint32Array = new Uint32Array(count);
  const follow: IHumanHairRandom = createHumanHairRandom(746);
  const arcs: Float64Array = new Float64Array(points);
  for (let i: number = 0; i < count; ++i) {
    const guide: number = i % GUIDES;
    const away: number = 0.008 * AutoMovieGeometryMath.pow(follow.next(), 0.55);
    const theta: number = 2 * PI * follow.next();
    const phase: number = 2 * PI * follow.next();
    const fly: number = follow.next() < 0.026 ? 3 : 1;
    const a: number = away * cos(theta);
    const b: number = away * sin(theta);
    const drop: number = 0.038 * (follow.next() - 0.5);
    tones[i] = (0.58 + 0.9 * follow.next()) * (fly > 1 ? 1.23 : 1);
    keys[i] = follow.key();
    let arc: number = 0;
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const from: number = 3 * (points * guide + k);
      const at: number = 3 * (points * i + k);
      const r: number = (1 - CLUMP * 0.009 * t) * (0.48 + 0.52 * ease(0, 0.3, t));
      const f: number = 0.00012 * FRIZZ * (t + 0.24) * fly;
      positions[at] = guides[from]! + b * r + f * cos(phase + 10 * t);
      positions[at + 1] = guides[from + 1]! + b * r * (1 - t) + drop * t * t * t;
      positions[at + 2] = guides[from + 2]! + a * r + f * sin(phase + 13 * t);
      if (k > 0) shell.clear(positions, at, 0.00055 + 0.00225 * ease(0, 4 / 23, t));
      positions[at]! += cx;
      positions[at + 1]! += cy;
      positions[at + 2]! += cz;
      if (k > 0)
        arc += Math.hypot(
          positions[at]! - positions[at - 3]!,
          positions[at + 1]! - positions[at - 2]!,
          positions[at + 2]! - positions[at - 1]!,
        );
      arcs[k] = arc;
    }
    const seed: number = follow.next();
    const taper: number = arc * (0.12 + 0.325 * Math.sqrt((0.381966 * guide + 0.43) % 1) + 0.07 * (seed - 0.5));
    const radius: number = RADIUS * (0.74 + 0.52 * follow.next());
    for (let k: number = 0; k < points; ++k)
      radii[points * i + k] = radius * (0.05 + 0.95 * ease(0, taper, arc - arcs[k]!));
  }
  return { count, points, positions, radii, tones, keys };
}

/**
 * Sample a centripetal Catmull-Rom curve at even distances, as `getPointAt` of
 * the source's three.js curve does.
 */
function sampleEvenly(nodes: Float64Array, into: Float64Array, start: number, count: number): void {
  const spans: number = nodes.length / 3 - 1;
  const fine: Float64Array = new Float64Array(3 * (spans * PARTS + 1));
  const read = (node: number, axis: number): number =>
    node < 0
      ? 2 * nodes[axis]! - nodes[3 + axis]!
      : node > spans
      ? 2 * nodes[3 * spans + axis]! - nodes[3 * spans - 3 + axis]!
      : nodes[3 * node + axis]!;
  // Fourth root of the squared distance.
  const gap = (node: number): number => Math.max(1e-4, Math.sqrt(Math.hypot(
    read(node + 1, 0) - read(node, 0), read(node + 1, 1) - read(node, 1), read(node + 1, 2) - read(node, 2),
  )));
  for (let span: number = 0; span < spans; ++span) {
    const before: number = gap(span - 1);
    const here: number = gap(span);
    const after: number = gap(span + 1);
    for (let axis: number = 0; axis < 3; ++axis) {
      const p0: number = read(span - 1, axis);
      const p1: number = read(span, axis);
      const p2: number = read(span + 1, axis);
      const p3: number = read(span + 2, axis);
      const m1: number = here * ((p1 - p0) / before - (p2 - p0) / (before + here) + (p2 - p1) / here);
      const m2: number = here * ((p2 - p1) / here - (p3 - p1) / (here + after) + (p3 - p2) / after);
      for (let part: number = 0; part <= PARTS; ++part) {
        const t: number = part / PARTS;
        fine[3 * (PARTS * span + part) + axis] = p1 + t * (m1 +
          t * (3 * (p2 - p1) - 2 * m1 - m2 + t * (2 * (p1 - p2) + m1 + m2)));
      }
    }
  }
  const arcs: Float64Array = new Float64Array(fine.length / 3);
  for (let k: number = 1; k < arcs.length; ++k)
    arcs[k] = arcs[k - 1]! + Math.hypot(
      fine[3 * k]! - fine[3 * k - 3]!, fine[3 * k + 1]! - fine[3 * k - 2]!, fine[3 * k + 2]! - fine[3 * k - 1]!,
    );
  let cell: number = 1;
  for (let k: number = 0; k < count; ++k) {
    const goal: number = arcs[arcs.length - 1]! * k / (count - 1);
    while (cell < arcs.length - 1 && arcs[cell]! < goal) ++cell;
    const mix: number = (goal - arcs[cell - 1]!) / (arcs[cell]! - arcs[cell - 1]!);
    for (let axis: number = 0; axis < 3; ++axis) {
      const from: number = fine[3 * cell - 3 + axis]!;
      into[start + 3 * k + axis] = from + mix * (fine[3 * cell + axis]! - from);
    }
  }
}

/** Guides of the source. */
const GUIDES: number = 480;

/** Nodes of a guide over the crown and below it. */
const CROWN: number = 10;
const FALL: number = 12;
const NODES: number = 1 + CROWN + FALL;

/** Parts of a span over which its length is summed. */
const PARTS: number = 9;

/** Gathering toward the tip and frizz of `settings`, percent. */
const CLUMP: number = 35;
const FRIZZ: number = 14;

/** Half width of a hair at the source's full width, metres. */
const RADIUS: number = 0.00021;
