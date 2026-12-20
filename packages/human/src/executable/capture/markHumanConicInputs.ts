import { AutoMovieGeometryConstruction, AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionCurve,
  IAutoMovieGeometryError,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftSectionFrame,
  IAutoMovieMark,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftAxis } from "../../internal/conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftResolver } from "../../internal/conic/conic-loft/humanConicLoftResolver";
import type { AutoMovieHumanCaptureCurves } from "./AutoMovieHumanCaptureCurves";
import { sampleHumanConicInput } from "./sampleHumanConicInput";

/**
 * Draw the authored conic inputs before conversion to a view loft. Resolve
 * shoulder matches at the knots and use the family's rolled, recentered or
 * native frame there. The rails join actual guide anchors and frame origins.
 * Native rows describe the knots alone. No cap, relief, interpolation between
 * rings or trimmed surface is sampled. Figure coordinates are metres.
 */
export function markHumanConicInputs(
  input: AutoMovieHumanCaptureCurves.IInput,
): AutoMovieHumanCaptureCurves.IOutput {
  const curves: IAutoMovieConstructionCurve[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  for (const { family, mirrored } of input.members) {
    const part: string = family.name;
    const own: IAutoMovieConstructionCurve[] = [];
    const guides: number[][] = [[], [], [], []];
    const origins: number[] = [];
    let path: string = part;
    try {
      const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
      const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
      for (const [index, station] of family.knots.entries()) {
        path = `${part}/section/${index}`;
        const section: IAutoMovieHumanConicSection.IChain =
          resolver.resolve(station);
        const chain: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
          section.input,
        );
        if (chain.fault !== null) throw new Error(chain.fault);
        const frame: IAutoMovieLoftSectionFrame = axis.at(station);
        const append = (out: number[], [u, v]: AutoMovieVector2Tuple): void => {
          for (let d: number = 0; d < 3; d++) {
            const mm: number =
              frame.origin[d]! + u * frame.u[d]! + v * frame.v[d]!;
            if (!Number.isFinite(mm))
              throw new Error("Nonfinite section coordinate.");
            out.push(mm / 1000);
          }
        };
        const points: number[] = [];
        const emit = (point: AutoMovieVector2Tuple): void =>
          append(points, point);
        for (const arc of chain.arcs) sampleHumanConicInput(arc, emit);
        own.push({
          id: path,
          part,
          kind: "section",
          closed: true,
          points,
          flagged: false,
        });
        for (const [q, rail] of guides.entries())
          append(rail, section.input.points[section.guides[q]!]!);
        append(origins, [0, 0]);
      }
      if (family.knots.length > 1) {
        for (const [q, points] of guides.entries())
          own.push({
            id: `${part}/guide/${q}`,
            part,
            kind: "guide",
            closed: false,
            points,
            flagged: false,
          });
        own.push({
          id: `${part}/axis`,
          part,
          kind: "axis",
          closed: false,
          points: origins,
          flagged: false,
        });
      }
    } catch (error) {
      errors.push({
        domain: "geometry",
        kind: "construction",
        severity: "error",
        path,
        value: part,
        expected: "A finite conic input at every authored knot.",
        reason: error instanceof Error ? error.message : String(error),
        fix: "Check section controls, knot stations and axis frames.",
      });
      continue;
    }
    curves.push(...own);
    if (mirrored)
      for (const curve of own)
        curves.push({
          ...curve,
          id: `${part}.mirror${curve.id.slice(part.length)}`,
          part: `${part}.mirror`,
          points: curve.points.map((n: number, i: number): number =>
            i % 3 === 2 ? -n : n,
          ),
        });
  }
  const value: IAutoMovieMark[] = AutoMovieGeometryConstruction.markConstructionCurves(
    curves,
    input.person,
  );
  return errors.length === 0
    ? { success: true, value, warnings: [] }
    : { success: false, value, errors, warnings: [] };
}
