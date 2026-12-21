import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairFlow } from "./IHumanHairFlow";

/**
 * Launch direction of one draped guide: the comb away from the parting, the
 * crown's whorl, the skin normal, the spikes and the fall, at least 0.20
 * outward.
 *
 * Ported from the initial tangent of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors) with its bangs and layers at zero and the whorl at the
 * middle of its author's ranges, turning the more frequent way. The author's
 * axes point to the wearer's left, backward and up.
 *
 * @param cranium Head whose half widths normalize the root.
 * @param flow Styled parting, sweep and spikes.
 * @param position Root on the skin, figure metres.
 * @param normal Unit outward skin normal at the root.
 * @returns Unit direction in the figure frame.
 */
export function launchHumanHair(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  flow: Pick<IHumanHairFlow, "part" | "spike" | "sweep">,
  position: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const [x, y, z]: AutoMovieVector3Tuple = Vector.sub(position, cranium.centre);
  const sphere: AutoMovieVector3Tuple | null =
    Vector.unit([-z / cranium.breadth, -x / cranium.depth, y / cranium.height]);
  if (sphere === null)
    throw new Error("A hair root lies at the head's centre.");
  const [sx, sy, sz]: AutoMovieVector3Tuple = sphere;
  // Inverse of the author's equal-area disk, where sz = 1 - 2 rho^2.
  const sine: number = Math.hypot(sx, sy);
  const rho: number = Math.sqrt(Math.max(0, (1 - sz) / 2));
  const part: number = flow.part ?? 0;
  const du: number = (sine === 0 ? 0 : 0.54 * rho * sx / sine) - 0.14 * part;
  const dv: number = (sine === 0 ? 0 : 0.54 * rho * sy / sine) -
    ((0.54 +
    0.64) / 2 -
    0.5);
  const away: number = Math.max(1e-4, Math.hypot(du, dv));
  const whorl: number = 0.35 * Math.exp(-(away / 0.22) * (away / 0.22));
  const side: number = flow.part === null
    ? 0
    : Math.tanh((-z - part * cranium.breadth) / 0.024);
  const front: number = clamp((0.025 + x) / cranium.depth);
  const crown: number = clamp((sz - 0.35) / 0.6);
  const { spike, sweep }: typeof flow = flow;
  const left: number = -normal[2];
  const back: number = -normal[0];
  const up: number = normal[1];
  // Spiral tangentially around the crown whorl instead of radiating straight
  // outward so short cuts do not open a bare cowlick dot at the whorl centre.
  const raw: AutoMovieVector3Tuple = [
    0.45 * sweep * side * front + whorl * (0.2 * du - 0.8 * dv) / away +
    (0.45 + 0.35 * spike) * left,
    0.3 * front + whorl * (0.2 * dv + 0.8 * du) / away +
    (0.4 + 0.3 * spike) * back,
    spike * (0.75 * clamp(sz + 0.25) + 0.25 * up) +
    (1 - spike) * (0.4 * up - 0.55 * (1 - 0.6 * crown)),
  ];
  const outward: number = raw[0] * left + raw[1] * back + raw[2] * up;
  const lift: number = Math.max(0, 0.2 - outward);
  const launch: AutoMovieVector3Tuple | null = Vector.unit([
    -(raw[1] + lift * back),
    raw[2] + lift * up,
    -(raw[0] + lift * left),
  ]);
  if (launch === null) throw new Error("A hair root has no launch direction.");
  return launch;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
