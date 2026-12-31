import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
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
  return [AutoMovieGeometryMath.sin(angle), -AutoMovieGeometryMath.cos(angle)] as const;
});

/**
 * Positive auricular supports and the negative entrance under the crus.
 * Use the resolved plate and its traced rays, including any unilateral
 * plate edit. None of these dimensions depend on the contouring cells.
 */
export function drawHumanEarRelief(
  ear: IHumanEar, turns: readonly number[], traced: readonly Ray[], detail: number,
  { tail, root: attachment }: IHumanEarForm, middle: number, round: number,
  missingFloor?: (detail: string) => void,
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
    const free = (1 - root) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(tail.turn, tail.turn + tail.ease / 2, turn) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(stop, stop - attachment.ease, turn);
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
    const exposed = free * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, round, available) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, round, clearance);
    const depth = Math.min(available / 2, clearance / 3);
    const crest = Math.max(edge[2], section[10]![2], centre[2] + radius, trough[2]);
    const top = crest + helix;
    const base = top + exposed * (trough[2] - depth - top);
    // Hold both walls inside the measured furrow until even the
    // bottom of the cutter clears the crest. Only then widen the
    // closing sections in air, so a fading cut cannot nick the roll.
    const lifted = AutoMovieGeometryUnitStepOperations.smoothstepBetween(crest, top, base);
    const width = available + lifted * (helix / 2 - available);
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
    const reach = AutoMovieGeometryMath.hypot(x, y);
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
  const limit = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): number => {
    const x = from[0] - back, y = from[1] - up;
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const square = dx * dx + dy * dy;
    const t = square > 0 ? AutoMovieGeometryMath.clamp(-(x * dx + y * dy) / square, 0, 1) : 0;
    room = Math.min(room, AutoMovieGeometryMath.hypot(x + t * dx, y + t * dy));
    // Distance alone is positive even when an edit moves the whole
    // floor past the centre. Count directed crossings of its rear ray.
    const across = x * dy - y * dx;
    if (y <= 0 && to[1] > up && across > 0) return 1;
    if (y > 0 && to[1] <= up && across < 0) return -1;
    return 0;
  };
  // The crus displaces the foot and the fillet can turn back inside
  // its original outline. The last retained floor course must enclose
  // the bore as well as the unrounded wall.
  let prior: Ray = traced.at(-1)!;
  let footTurns = 0;
  let floorTurns = 0;
  for (const ray of traced) {
    footTurns += limit(prior.base, ray.base);
    floorTurns += limit(prior.section[7]!, ray.section[7]!);
    prior = ray;
  }
  if (footTurns !== 1 || floorTurns !== 1 || !(room > 0))
    missingFloor?.(`The foot and rounded floor wind ${footTurns} and ${floorTurns} times about the canal centre, with ${room} mm to the nearest chord.`);
  const radius = Math.min(0.1 * wide, 0.45 * room);
  const x = back - 0.42 * radius;
  const y = up - 0.6 * radius;
  // ESTIMATE: enter a fifth of a plate breadth, bending slightly
  // forward. Keep the deep pole within the conchal backing.
  const canal = (depth: number, [across, rise]: AutoMovieVector2Tuple) => place([
    x + radius * depth + across, y + rise,
    floor + depth * wide + (middle - floor) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.22, 0, depth),
  ]);
  const minor: number = 0.82 * radius;
  const bore: AutoMovieVector2Tuple[] = CIRCLE.map(([a, b]) => [minor * a, radius * b]);
  const courses = [
    [-0.21, 0.4], [-0.18, 0.75], [-0.1, 0.91], [0, 1], [0.13, 1.03], [0.34, 1],
  ] as const;
  return {
    helix: roll,
    helixGroove,
    conchaBack,
    earCanal: {
      // Keep two cells across the last regular section before the
      // deep pole, even when the fitted wall constrains the radius.
      detail: minor > 0 ? Math.min(detail / 2, minor * courses[0][1]) : detail / 2,
      start: canal(-0.22, [0, 0]),
      end: canal(0.48, [0, 0]),
      rows: courses.map(([depth, scale]) => bore.map(([a, b]) => canal(depth, [scale * a, scale * b]))),
    },
  };
}
