import { AutoMovieEngineLoftSection, AutoMovieEngineLoftStations } from "@automovie/engine";
import type { IAutoMovieHumanSurfaceBoundary, IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import { AutoMovieHumanBodyApertures } from "../../../generation/AutoMovieHumanBodyApertures";
import { AutoMovieHumanBodySurfacePhases } from "../../../generation/AutoMovieHumanBodySurfacePhases";
import { AutoMovieHumanBodySurfacePoles } from "../../../generation/AutoMovieHumanBodySurfacePoles";
import { AutoMovieHumanBodySurfaceRead } from "../../../generation/AutoMovieHumanBodySurfaceRead";

export function loft(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  domes: AutoMovieHumanBodySurfacePoles.DomeNormals,
): void {
  const phases: number[] = AutoMovieHumanBodySurfacePhases.ownPhases(
    context,
    target,
  );
  const bottom: IAutoMovieHumanSurfaceBoundary =
    AutoMovieHumanBodySurfacePoles.boundary(context, target, "bottom");
  const top: IAutoMovieHumanSurfaceBoundary =
    AutoMovieHumanBodySurfacePoles.boundary(context, target, "top");
  // Retained caps use the actual source domain. Event-owned boundaries do
  // not restore a cut-away end, and legacy calibrated domes stay separate.
  const bottomTip: number | null =
    bottom.kind === "pole"
      ? AutoMovieHumanBodySurfaceRead.capHeight(target, "bottom")
      : null;
  const topTip: number | null =
    top.kind === "pole"
      ? AutoMovieHumanBodySurfaceRead.capHeight(target, "top")
      : null;
  const bottomY: number =
    bottomTip ??
    (bottom.kind === "pole"
      ? AutoMovieHumanBodySurfacePoles.domeBase(context, target, "bottom")
      : null) ??
    AutoMovieHumanBodySurfaceRead.endHeight(target, "bottom");
  const topY: number =
    topTip ??
    (top.kind === "pole"
      ? AutoMovieHumanBodySurfacePoles.domeBase(context, target, "top")
      : null) ??
    AutoMovieHumanBodySurfaceRead.endHeight(target, "top");
  // Bisection stations, refined where the rings pass near an opening. A
  // A legacy zero end can be omitted. A source-owned positive principal
  // section is already inside its true pole and must remain in the loft.
  const bisected: number[] = AutoMovieHumanBodyApertures.detail(
    context.details,
    target,
    AutoMovieHumanBodyApertures.refine(
      context.apertures,
      target,
      AutoMovieEngineLoftStations.bisect(
        target,
        bottomY,
        topY,
        context.tolerance,
      ),
      phases,
    ),
    phases,
  );
  const heights: number[] = bisected.filter(
    (station: number, index: number): boolean => {
      if (station === bottomTip || station === topTip) return false;
      if (
        index === 0 &&
        bottom.kind === "pole" &&
        bottomTip === null &&
        (target.pole?.end === "bottom" ||
          target.opposite?.end === "bottom") &&
        !positiveEnd(target, "bottom")
      )
        return false;
      if (
        index === bisected.length - 1 &&
        top.kind === "pole" &&
        topTip === null &&
        (target.pole?.end === "top" || target.opposite?.end === "top") &&
        !positiveEnd(target, "top")
      )
        return false;
      return true;
    },
  );

  // Ring and phase set at each station. Ends come from their boundaries
  // when inherited or owned, and are generated here when the end is a
  // pole.
  const ringPhases: (readonly number[])[] = [];
  const rings: number[][] = heights.map((y: number, k: number): number[] => {
    const end: IAutoMovieHumanSurfaceBoundary | undefined =
      k === 0 ? bottom : k === heights.length - 1 ? top : undefined;
    if (
      end !== undefined &&
      (end.kind === "own" || end.kind === "inherited")
    ) {
      ringPhases.push(
        end.kind === "inherited"
          ? AutoMovieHumanBodySurfacePhases.inheritedPhases(
              context,
              target,
              y,
              end.ring,
            )
          : phases,
      );
      return end.ring;
    }

    ringPhases.push(phases);
    return AutoMovieHumanBodySurfaceRead.ringVertices(
      context,
      target,
      y,
      phases,
    );
  });

  // Bands between consecutive stations, grouped by principal interval.
  for (let k: number = 0; k + 1 < heights.length; k++) {
    AutoMovieHumanLoftMesh.group(
      context.mesh,
      AutoMovieHumanBodySurfaceRead.interval(
        target,
        heights[k]!,
        heights[k + 1]!,
      ),
    );
    // Rings with one shared phase set join by a band, leaving out the
    // cells inside a root loop; inherited rings join by a zipper.
    if (ringPhases[k] === ringPhases[k + 1])
      AutoMovieHumanBodySurfacePoles.cells(
        context,
        target,
        rings[k]!,
        rings[k + 1]!,
        heights[k]!,
        heights[k + 1]!,
        ringPhases[k]!,
      );
    else
      AutoMovieHumanBodySurfacePoles.zipped(
        context,
        target,
        rings[k]!,
        ringPhases[k]!,
        rings[k + 1]!,
        ringPhases[k + 1]!,
        heights[k]!,
        heights[k + 1]!,
      );
  }

  // Poles close the ends that no event owns, but for a pole a root winds
  // round, whose cells the root left out; an appendage keeps its root
  // ring for its strip.
  function wound(end: "bottom" | "top"): boolean {
    return (
      (target.pole?.end === end || target.opposite?.end === end) &&
      (context.roots.get(target.name) ?? []).some(
        (r): boolean => r.appendage?.winding !== undefined,
      )
    );
  }
  if (bottom.kind === "pole" && !wound("bottom"))
    AutoMovieHumanBodySurfacePoles.pole(context, target, "bottom", rings[0]!, domes);
  if (top.kind === "pole" && !wound("top"))
    AutoMovieHumanBodySurfacePoles.pole(
      context,
      target,
      "top",
      rings[rings.length - 1]!,
      domes,
    );
  if (bottom.kind === "root")
    context.ends.set(target.name, {
      ring: rings[0]!,
      phases: ringPhases[0]!,
    });
  if (top.kind === "root")
    context.ends.set(target.name, {
      ring: rings[rings.length - 1]!,
      phases: ringPhases[ringPhases.length - 1]!,
    });
}

/*
 * Read the actual explicit regular section, independently of physical station
 * jets. Native conic principal sections have distinct cardinal values.
 * Genuine legacy absence keeps its previous endpoint policy; no retained
 * source domain is bypassed to replay an unavailable cap.
 */
function positiveEnd(
  target: IAutoMovieLoftChain,
  end: "bottom" | "top",
): boolean {
  const source: ReturnType<typeof AutoMovieEngineLoftSection.phase> =
    AutoMovieEngineLoftSection.phase(
      target,
      AutoMovieHumanBodySurfaceRead.endHeight(target, end),
    );
  if (source === null) return false;
  const first: readonly number[] = source(0).p;
  return [Math.PI / 2, Math.PI, (3 * Math.PI) / 2].some(
    (phase: number): boolean =>
      source(phase).p.some(
        (value: number, axis: number): boolean => value !== first[axis],
      ),
  );
}
