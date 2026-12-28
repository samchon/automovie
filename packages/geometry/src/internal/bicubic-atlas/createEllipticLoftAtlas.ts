import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieEllipticLoft,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISectionPlace } from "../loft/ISectionPlace";
import { placeSectionPoint } from "../loft/placeSectionPoint";
import { placeSectionSpans } from "../loft/placeSectionSpans";
import { circleControls } from "./circleControls";
import { selectCircleArc } from "./selectCircleArc";

/**
 * Ring every control row with the controls of as many circular cubics as the
 * tolerance needs, four at least.
 *
 * Each row lies in its own place, so a section between two stations is the
 * ellipse of the Bernstein means of centre, half-axes and axes.
 */
export function createEllipticLoftAtlas(
  input: IAutoMovieCreateEllipticLoftAtlas.IInput,
): IAutoMovieResult<IAutoMovieCreateEllipticLoftAtlas.IResult, IAutoMovieGeometryError, null> {
  if (
    !input.loft.spans.length ||
    !input.topologyDomain.trim() ||
    input.tolerance <= 0 ||
    input.maxCells <= 0 ||
    input.maxVertices <= 0
  )
    return refuseGeometry("surface",
      "An ordered elliptic loft, identity and positive atlas budgets are required",
      { value: input },
    );
  const fields: readonly ("radiusX" | "radiusZ" | "centreX" | "centreZ")[] = [
    "radiusX",
    "radiusZ",
    "centreX",
    "centreZ",
  ];
  let maximumRadius: number = 0;
  for (let index: number = 0; index < input.loft.spans.length; index++) {
    const span: IAutoMovieEllipticLoft["spans"][number] =
      input.loft.spans[index];
    const previous: IAutoMovieEllipticLoft["spans"][number] | undefined =
      input.loft.spans[index - 1];
    if (
      span.interval.lowerY >= span.interval.upperY ||
      (previous !== undefined &&
        previous.interval.upperY !== span.interval.lowerY)
    )
      return refuseGeometry("surface",
        "Elliptic loft intervals must be increasing and exactly adjacent",
        { path: `$input.loft.spans[${index}].interval`, value: span.interval },
      );
    for (const field of fields) {
      const radius: boolean = field === "radiusX" || field === "radiusZ";
      for (let control: number = 0; control < 4; control++) {
        const value: number = span[field][control];
        if (radius && value <= 0)
          return refuseGeometry("surface", "Elliptic radii need positive controls", {
            path: `$input.loft.spans[${index}].${field}[${control}]`,
            value,
          });
        if (radius) maximumRadius = Math.max(maximumRadius, value);
      }
      if (previous !== undefined && previous[field][3] !== span[field][0])
        return refuseGeometry("surface",
          "Adjacent elliptic profiles must share their endpoint coefficients exactly",
          { path: `$input.loft.spans[${index}].${field}[0]`, value: span[field][0] },
        );
    }
  }
  const placed: ReturnType<typeof placeSectionSpans> = placeSectionSpans(
    input.loft.spans.map((span) => span.interval),
    input.frames,
  );
  if (!placed.success) return placed;
  let maxStretch: number = 0;
  for (let i: number = 0; i < placed.value.length; ++i) {
    const stretch: number = placed.value[i]!.stretch;
    if (stretch > maxStretch) maxStretch = stretch;
  }
  const extent: number = maximumRadius * maxStretch;
  // Arcs that miss by less than the rounding of a coordinate gain nothing.
  const permitted: number = Math.max(
    input.tolerance / extent,
    Number.EPSILON / 2,
  );
  const { arcs, arc } = selectCircleArc(permitted);
  const circle: readonly [number, number][] = circleControls(arcs, arc.handle);
  const controls: IAutoMovieVector3[] = [];
  const patches: IAutoMovieBicubicAtlasGeometry["patches"] = [];
  for (let index: number = 0; index < input.loft.spans.length; index++) {
    const span: IAutoMovieEllipticLoft["spans"][number] =
      input.loft.spans[index];
    for (let row: number = index === 0 ? 0 : 1; row < 4; row++) {
      const place: ISectionPlace = placed.value[index]!.controls[row]!;
      const x0: number = span.centreX[row];
      const z0: number = span.centreZ[row];
      const rx: number = span.radiusX[row];
      const rz: number = span.radiusZ[row];
      for (const angular of circle) {
        const [x, y, z]: [number, number, number] = placeSectionPoint(
          place,
          x0 + rx * angular[0],
          z0 + rz * angular[1],
        );
        // Detects overflow of this code's own control placement, not an
        // invalid input.
        if (
          overflowsBinary64(x) ||
          overflowsBinary64(y) ||
          overflowsBinary64(z)
        )
          return refuseGeometry("surface",
            "Elliptic loft coefficient is not representable in model metres",
            { path: `$input.loft.spans[${index}]`, value: { row, x, y, z } },
          );
        controls.push({ x, y, z });
      }
    }
    for (let sector: number = 0; sector < 4 * arcs; sector++) {
      const controlIds: number[] = [];
      const sectorStart: number = 3 * sector;
      for (let row: number = 0; row < 4; row++) {
        const first: number = circle.length * (3 * index + row);
        for (let angular: number = 0; angular < 4; angular++)
          controlIds.push(first + ((sectorStart + angular) % circle.length));
      }
      patches.push({ id: `span.${index}.arc.${sector}`, controlIds });
    }
  }
  const boundaryAuthorities: NonNullable<
    IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
  > = [];
  const boundaryBindings: NonNullable<
    IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
  > = [];
  const authorities: Map<string, string> = new Map();
  const sides: readonly (readonly number[])[] = [
    [0, 1, 2, 3],
    [3, 7, 11, 15],
    [12, 13, 14, 15],
    [0, 4, 8, 12],
  ];
  for (const patch of patches) {
    const patchIds: readonly number[] = patch.controlIds;
    for (let side: number = 0; side < 4; side++) {
      const slots: readonly number[] = sides[side]!;
      const c0: number = patchIds[slots[0]!]!;
      const c1: number = patchIds[slots[1]!]!;
      const c2: number = patchIds[slots[2]!]!;
      const c3: number = patchIds[slots[3]!]!;
      const reversed: boolean = c0 > c3;
      const a0: number = reversed ? c3 : c0;
      const a1: number = reversed ? c2 : c1;
      const a2: number = reversed ? c1 : c2;
      const a3: number = reversed ? c0 : c3;
      const key: string = `${a0}:${a1}:${a2}:${a3}`;
      let authority: string | undefined = authorities.get(key);
      if (authority === undefined) {
        authority = `edge.${authorities.size}`;
        authorities.set(key, authority);
        boundaryAuthorities.push({ id: authority, controlIds: [a0, a1, a2, a3] });
      }
      boundaryBindings.push({
        patch: patch.id,
        side: side as 0 | 1 | 2 | 3,
        authority,
        start: reversed ? 1 : 0,
        end: reversed ? 0 : 1,
        normalFan: patch.id,
      });
    }
  }
  return {
    success: true,
    value: {
      geometry: {
        type: "bicubic-atlas",
        topologyDomain: input.topologyDomain,
        controls,
        patches,
        boundaryAuthorities,
        boundaryBindings,
        tolerance: input.tolerance,
        maxCells: input.maxCells,
        maxVertices: input.maxVertices,
      },
      arcs: 4 * arcs,
      arcDeviationBound: Math.max(Number.MIN_VALUE, arc.miss * extent),
    },
  };
}
