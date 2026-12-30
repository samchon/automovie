import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanEarForm } from "./IHumanEarForm";
import { betweenHumanPoints } from "./betweenHumanPoints";
import type { traceHumanEar } from "./traceHumanEar";

type Ray = ReturnType<typeof traceHumanEar>;
const CIRCLE = Array.from({ length: 20 }, (_, i) => {
  const angle = Math.PI * i / 10;
  return [M.sin(angle), -M.cos(angle)] as const;
});

/**
 * Positive auricular supports and the negative entrance under the crus.
 * Use the resolved plate and its traced rays, including any unilateral
 * plate edit. None of these dimensions depend on the contouring cells.
 */
export function drawHumanEarRelief(
  ear: IHumanEar, turns: readonly number[], traced: readonly Ray[], detail: number,
  { tail, root: attachment }: IHumanEarForm, middle: number, round: number,
): Readonly<Record<"helix" | "helixGroove" | "conchaBack" | "earCanal", IHumanSkinSketch>> {
  const { middle: [back, up, floor], wide, helix, place } = ear;
  // The roll begins over the lobule and dives back into the attached
  // edge above the tragus. Its exposed crest follows the traced free
  // margin, with both ends buried in the existing plate.
  // A measured attachment can bring the anterior end forward or back.
  // Keep one buried station after the roll has entered the attachment.
  const attached = traced.findIndex(({ root }, i) => turns[i]! >= 0.5 && root === 1);
  const stop: number = attached < 0
    ? attachment.lobule - attachment.free / 2
    : turns[Math.min(attached + 1, turns.length - 1)]!;
  const arc = traced.flatMap(({ edge, across: axis, root, section }, i) => {
    const turn = turns[i]!;
    if (turn < tail.turn || turn > stop) return [];
    const free = (1 - root) * U.smoothstepBetween(tail.turn, tail.turn + tail.ease / 2, turn) *
      U.smoothstepBetween(stop, stop - attachment.ease, turn);
    const radius = helix * (0.28 + 0.26 * free);
    const [x, y, z] = section[21]!;
    // At the root the edge itself can lie on the other side of the
    // head skin. Follow the sloping attachment there.
    const centre: AutoMovieVector3Tuple = [
      x + free * (edge[0] - 0.55 * helix * axis[0] - x),
      y + free * (edge[1] - 0.55 * helix * axis[1] - y),
      z + free * (edge[2] - z) - (0.65 - 0.32 * free) * helix,
    ];
    // Keep the exact source column even when authored knots split
    // a single interval in the regular ring.
    // The middle of the rounded scapha lies between the two inside
    // samples of its quadratic turn. The roll and its undercut share
    // this radial plane even when an authored plate bends along it.
    const trough = betweenHumanPoints(section[13]!, section[14]!, 0.5);
    const span = (row: number): number => {
      const point = section[row]!;
      return (point[0] - trough[0]) * axis[0] + (point[1] - trough[1]) * axis[1];
    };
    // ESTIMATE the hollow under the free lip as half a helix wide
    // on either side, limited to the space between the antihelix and
    // the roll. Leave the posterior cartilage under the incision.
    const room = Math.min(-span(10), span(21));
    // At a closed furrow lift the entire cutter clear of the margin
    // instead of collapsing a row against the attachment.
    const requested = ear.scapha === undefined ? helix / 2 : ear.scapha * Math.max(0, span(21));
    // Read the returning shell directly below the incision. On a
    // folded back the first crossing from the scapha limits the cut.
    let skin = Infinity;
    let previous = span(28);
    for (let k = 29; k < section.length; ++k) {
      const next = span(k);
      if (previous * next <= 0) {
        const a = section[k - 1]![2], b = section[k]![2];
        const z = previous === next ? Math.max(a, b) : a + previous / (previous - next) * (b - a);
        skin = Math.min(skin, trough[2] - z);
      }
      previous = next;
    }
    // Keep one round on each side of the groove, including against
    // the back shell. Lift the cutter where the free cartilage ends.
    const available = Math.max(0, Math.min(requested, room - round));
    const clearance = skin === Infinity ? 0 : Math.max(0, skin - 2 * round);
    const exposed = free * U.smoothstepBetween(0, round, available) *
      U.smoothstepBetween(0, round, clearance);
    const width = helix / 2 + exposed * (available - helix / 2);
    const depth = Math.min(width / 2, clearance / 3);
    const top = Math.max(edge[2], section[10]![2], centre[2] + radius, trough[2]) + helix;
    const base = top + exposed * (trough[2] - depth - top);
    const height = top + helix - base;
    // Sketch the cartilage and the cut together in millimetres.
    // Only the upper half of the cutter stretches to clear the ear.
    // Stretching the bottom too turns a shallow incision into a slit.
    const bottom: number = Math.min(width, height / 2);
    const roll: AutoMovieVector2Tuple[] = [];
    const groove: AutoMovieVector2Tuple[] = [];
    for (const [across, out] of CIRCLE) {
      roll.push([radius * across, centre[2] + radius * out]);
      groove.push([width * across, base + bottom + out * (out < 0 ? bottom : height - bottom)]);
    }
    const station = (origin: AutoMovieVector3Tuple, [r, z]: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
      place([origin[0] + r * axis[0], origin[1] + r * axis[1], z]);
    return [{ centre, trough, station, roll, groove, bearing: i / turns.length }];
  });
  const body = arc.slice(1, -1);
  const helixTurns = body.map(({ bearing }) => bearing);
  const roll: IHumanSkinSketch = {
    detail,
    helixTurns,
    start: place(arc[0]!.centre),
    end: place(arc.at(-1)!.centre),
    rows: body.map(({ centre, station, roll }) => roll.map((point) => station(centre, point))),
  };
  // Lift both poles out of the plate. The cutter leaves the lobule
  // and the attached anterior margin intact as the roll disappears.
  const pole = ({ station, trough, groove }: (typeof arc)[number]): AutoMovieVector3Tuple =>
    station(trough, [0, (groove[0]![1] + groove[groove.length / 2]![1]) / 2]);
  const helixGroove: IHumanSkinSketch = {
    detail: detail / 2,
    helixTurns,
    start: pole(arc[0]!),
    end: pole(arc.at(-1)!),
    rows: body.map(({ trough, station, groove }) => groove.map((point) => station(trough, point))),
  };

  // Behind the concha the cartilage continues to the skull. Carry the
  // posterior bulge from the conchal rim down towards the buried shell.
  // ESTIMATE: a round return over two helix widths on the posterior side.
  const backAt = (share: number) => place([back, up, floor - share * wide]);
  const outline: AutoMovieVector2Tuple[] = traced.map(({ rim }) => {
    const x = rim[0] - back;
    const y = rim[1] - up;
    const reach = M.hypot(x, y);
    if (reach === 0) return [x, y];
    const wall = helix * (0.5 + 1.5 * Math.max(0, x / reach));
    const scale = 1 + wall / reach;
    return [scale * x, scale * y];
  });
  const conchaBack: IHumanSkinSketch = {
    detail,
    start: backAt(0.44),
    end: backAt(0.04),
    rows: ([
      [0.4, 0.44], [0.34, 0.8], [0.26, 1], [0.17, 1], [0.1, 0.84], [0.06, 0.5],
    ] as const).map(([depth, reach]) => outline.map(([x, y]) =>
      place([back + reach * x, up + reach * y, floor - depth * wide]))),
  };

  // Only the visible meatus is cut. Bound its elliptical mouth by the
  // nearest measured wall, below and anterior to the helicine crus.
  let room = Infinity;
  // The closest point on a long chord can lie between the sampled
  // rays, especially when an authored outline moves the intertragic notch.
  let prior = traced.at(-1)!.base;
  for (const { base } of traced) {
    const x = prior[0] - back, y = prior[1] - up;
    const dx = base[0] - prior[0], dy = base[1] - prior[1];
    const square = dx * dx + dy * dy;
    const t = square > 0 ? M.clamp(-(x * dx + y * dy) / square, 0, 1) : 0;
    room = Math.min(room, M.hypot(x + t * dx, y + t * dy));
    prior = base;
  }
  const radius = Math.min(0.1 * wide, 0.45 * room);
  const x = back - 0.42 * radius;
  const y = up - 0.6 * radius;
  // ESTIMATE: enter a fifth of a plate breadth, bending slightly
  // forward. Keep the deep pole within the conchal backing.
  const canal = (depth: number, [across, rise]: AutoMovieVector2Tuple) => place([
    x + radius * depth + across, y + rise,
    floor + depth * wide + (middle - floor) * U.smoothstepBetween(-0.22, 0, depth),
  ]);
  const bore: AutoMovieVector2Tuple[] = CIRCLE.map(([a, b]) => [0.82 * radius * a, radius * b]);
  return {
    helix: roll,
    helixGroove,
    conchaBack,
    earCanal: {
      detail: detail / 2,
      start: canal(-0.22, [0, 0]),
      end: canal(0.48, [0, 0]),
      rows: ([
        [-0.21, 0.4], [-0.18, 0.75], [-0.1, 0.91], [0, 1], [0.13, 1.03], [0.34, 1],
      ] as const).map(([depth, scale]) => bore.map(([a, b]) => canal(depth, [scale * a, scale * b]))),
    },
  };
}
