import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionAlong } from "./humanConicSectionAlong";
import { humanConicSectionBoundedShoulder } from "./humanConicSectionBoundedShoulder";
import { humanConicSectionClamp } from "./humanConicSectionClamp";
import { humanConicSectionDependents } from "./humanConicSectionDependents";
import { humanConicSectionFrame } from "./humanConicSectionFrame";
import { humanConicSectionLeastOf } from "./humanConicSectionLeastOf";
import { humanConicSectionMeet } from "./humanConicSectionMeet";
import { humanConicSectionNeighbours } from "./humanConicSectionNeighbours";
import { humanConicSectionOffsets } from "./humanConicSectionOffsets";
import { humanConicSectionPlace } from "./humanConicSectionPlace";

/**
 * Prepare the field offsets, guide order and anchor dependencies of a fixed
 * section layout. The returned reader resolves each new field vector into
 * independent points, tangents and shoulders.
 *
 * @param layout The fixed layout for every section read in this scope.
 * @returns The original section law applied to one field vector at a time.
 * @evidence contracts/development/implementation.md#principled-implementation Reuses the original layout offsets, extreme frame, dependent anchor order and arc limits. The section still resolves in their original order with the same geometric operations.
 * @evidence contracts/development/implementation.md#efficient-algorithms Layout scans, dependency sort and arc minimum selection occur once for the requested layout. Each field reading allocates only its own section data.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The closure borrows the fixed layout and its prepared topology for the caller's scope. No section result is retained between readings.
 * @evidence contracts/development/common.md#meaningful-documentation States the required fixed layout and the independent output of each field reading.
 */
export function humanConicSectionPrepare(
  layout: IAutoMovieHumanConicSection.ILayout,
): (values: readonly number[]) => IAutoMovieHumanConicSection.IChain {
  const plan = planLayout(layout);
  return (values) => resolveLayout(values, layout, plan);
}

/** Read the static relationships between anchors and arcs. */
function planLayout(layout: IAutoMovieHumanConicSection.ILayout) {
  const K: number = layout.anchors.length;
  const { at, shoulders } = humanConicSectionOffsets(layout);
  const boxed: number[] = layout.anchors.flatMap((anchor, k) =>
    anchor.guide === true ? [k] : [],
  );
  const frames = layout.anchors.map((anchor, k) =>
    anchor.kind === "f" ? humanConicSectionFrame(k, layout) : null,
  );
  const ordered = humanConicSectionDependents(layout);
  const arcs = Array.from({ length: K }, (_, k) => {
    const arc = layout.mirror && k === K - 1 ? K - 2 : k;
    return { arc, least: humanConicSectionLeastOf(layout, arc) ?? 0 };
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
      previous = humanConicSectionAlong(previous, values[at[k]!]!);
      const placed: IResolvePlaced = humanConicSectionPlace(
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
    const [before, after]: [number, number] = humanConicSectionNeighbours(
      k,
      points,
    );
    const p0: AutoMovieVector2Tuple = points[before]!;
    const p2: AutoMovieVector2Tuple = points[after]!;
    const share: number = humanConicSectionClamp(values[at[k]!]!);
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
    const corner: AutoMovieVector2Tuple = humanConicSectionMeet(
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
    return humanConicSectionBoundedShoulder(values[shoulders + arc]!, least);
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

/**
 * Largest share of the way to a box corner that a guide's touch offset may take.
 */
const CORNER: number = 0.92;

interface IResolvePlaced {
  point: AutoMovieVector2Tuple;
  tangent: AutoMovieVector2Tuple;
}
