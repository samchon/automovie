import type { AutoMovieVector2Tuple, IAutoMovieHumanConicSection, IAutoMovieViewChain } from "@automovie/interface";

import { offsets } from "./offsets";
import { dependents } from "./dependents";
import { frame } from "./frame";
import { along } from "./along";
import { place } from "./place";
import { neighbours } from "./neighbours";
import { leastOf } from "./leastOf";
import { clamp } from "./clamp";
import { meet } from "./meet";
import { boundedShoulder } from "./boundedShoulder";

export function prepare(
  layout: IAutoMovieHumanConicSection.ILayout,
): (values: readonly number[]) => IAutoMovieHumanConicSection.IChain {
  const plan = planLayout(layout);
  return (values) => resolveLayout(values, layout, plan);
}

/** Read the static relationships between anchors and arcs. */
function planLayout(layout: IAutoMovieHumanConicSection.ILayout) {
  const K: number = layout.anchors.length;
  const { at, shoulders } = offsets(layout);
  const boxed: number[] = layout.anchors.flatMap((anchor, k) =>
    anchor.guide === true ? [k] : [],
  );
  const frames = layout.anchors.map((anchor, k) =>
    anchor.kind === "f" ? frame(k, layout) : null,
  );
  const ordered = dependents(layout);
  const arcs = Array.from({ length: K }, (_, k) => {
    const arc = layout.mirror && k === K - 1 ? K - 2 : k;
    return { arc, least: leastOf(layout, arc) ?? 0 };
  });
  return { K, at, shoulders, boxed, frames, ordered, arcs };
}

/** Resolve new fields against a prepared layout using independent sections. */
function resolveLayout(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
  plan: ReturnType<typeof planLayout>,
): IAutoMovieHumanConicSection.IChain {
  const { K, at, shoulders, boxed, frames, ordered, arcs } = plan;
  const points: (AutoMovieVector2Tuple | null)[] =
    new Array<AutoMovieVector2Tuple | null>(K).fill(null);
  const tangents: (AutoMovieVector2Tuple | null)[] =
    new Array<AutoMovieVector2Tuple | null>(K).fill(null);

  // Extremes first: an extreme's tangent follows the counter-clockwise travel of the chain.
  layout.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      if (anchor.kind !== "u" && anchor.kind !== "v") return;
      const p: AutoMovieVector2Tuple =
        anchor.mid === true
          ? [values[at[k]!]!, 0]
          : [values[at[k]!]!, values[at[k]! + 1]!];
      points[k] = p;
      tangents[k] =
        anchor.kind === "u" ? [0, p[0] > 0 ? 1 : -1] : [p[1] > 0 ? -1 : 1, 0];
    },
  );

  // A guide that reaches its box's corner leaves its arc no first leg. Where one point of a section is both its forward
  // and its side extreme (a section standing like a diamond in its chart) the touch offset would do exactly that, so each
  // guide is held inside the share CORNER of the way to the corners its two neighbouring guides set.
  if (!layout.mirror && boxed.length === 4)
    boxed.forEach((k: number, q: number): void => {
      const across: 0 | 1 = q % 2 === 0 ? 1 : 0;
      const a: number = points[boxed[(q + 1) % 4]!]![across];
      const b: number = points[boxed[(q + 3) % 4]!]![across];
      const p: AutoMovieVector2Tuple = points[k]!;
      p[across] = Math.min(
        CORNER * Math.max(a, b),
        Math.max(CORNER * Math.min(a, b), p[across]),
      );
    });

  // Then the feature points in order, each on the chord of its frame (`frame`: the extremes either side of its run), past the feature
  // before it in the run (`along`).
  let previous: number = 0;
  layout.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      if (anchor.kind !== "f") return;
      if (k === 0 || layout.anchors[k - 1]!.kind !== "f") previous = 0;
      const [before, after] = frames[k]!;
      previous = along(previous, values[at[k]!]!);
      const placed: IResolvePlaced = place(
        points[before]!,
        points[after]!,
        previous,
        values[at[k]! + 1]!,
        values[at[k]! + 2]!,
      );
      points[k] = placed.point;
      tangents[k] = placed.tangent;
    },
  );

  // Then the anchors that stand on their neighbours' triangle or chord, lower levels first.
  for (const k of ordered) {
    const [before, after]: [number, number] = neighbours(k, points);
    const p0: AutoMovieVector2Tuple = points[before]!;
    const p2: AutoMovieVector2Tuple = points[after]!;
    const share: number = clamp(values[at[k]!]!);
    if (layout.anchors[k]!.kind === "i") {
      const angle: number =
        Math.atan2(p2[1] - p0[1], p2[0] - p0[0]) + values[at[k]! + 1]!;
      points[k] = [
        p0[0] + share * (p2[0] - p0[0]),
        p0[1] + share * (p2[1] - p0[1]),
      ];
      tangents[k] = [Math.cos(angle), Math.sin(angle)];
      continue;
    }
    const corner: AutoMovieVector2Tuple = meet(
      p0,
      tangents[before]!,
      p2,
      tangents[after]!,
    );
    const middle: AutoMovieVector2Tuple = [
      (p0[0] + p2[0]) / 2,
      (p0[1] + p2[1]) / 2,
    ];
    points[k] = [
      middle[0] + share * (corner[0] - middle[0]),
      middle[1] + share * (corner[1] - middle[1]),
    ];
    tangents[k] = [p2[0] - p0[0], p2[1] - p0[1]];
  }
  const input: IAutoMovieViewChain.IInput = {
    points: [],
    tangents: [],
    shoulders: [],
  };
  const guides: number[] = [];
  function rho({ arc, least }: (typeof arcs)[number]): number {
    return boundedShoulder(values[shoulders + arc]!, least);
  }
  for (let k: number = 0; k < K; ++k) {
    if (layout.anchors[k]!.guide === true) guides.push(input.points.length);
    input.points.push(points[k]!);
    input.tangents.push(tangents[k]!);
    input.shoulders.push(rho(arcs[k]!));
  }
  if (layout.mirror)
    for (let k: number = K - 2; k >= 1; --k) {
      if (
        layout.anchors[k]!.kind === "v" &&
        layout.anchors[k]!.guide === true
      )
        guides.push(input.points.length);
      input.points.push([points[k]![0], -points[k]![1]]);
      input.tangents.push([-tangents[k]![0], tangents[k]![1]]);
      input.shoulders.push(rho(arcs[k - 1]!));
    }
  return { input, guides };
}

/*
 * Largest share of the way to a box corner that a guide's touch offset may take.
 */
const CORNER: number = 0.92;

interface IResolvePlaced {
  point: AutoMovieVector2Tuple;
  tangent: AutoMovieVector2Tuple;
}
