import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanNativeGirthClosureSolve } from "../../calibration/native-girth-closure/humanNativeGirthClosureSolve";
import { humanCurvatureMatchSpec } from "../../limbs/curvature-match/humanCurvatureMatchSpec";
import { humanConicSectionBilateral } from "../conic-section/humanConicSectionBilateral";
import { humanConicSectionBoundedShoulder } from "../conic-section/humanConicSectionBoundedShoulder";
import { humanConicSectionClamp } from "../conic-section/humanConicSectionClamp";
import { humanConicSectionLimb } from "../conic-section/humanConicSectionLimb";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import type { IHumanMeasuredArcPair } from "./IHumanMeasuredArcPair";
import type { IHumanMeasuredSide } from "./IHumanMeasuredSide";
import type { IHumanMeasuredWall } from "./IHumanMeasuredWall";

/**
 * Compile ordered measurements into eight rational quadratics per station.
 *
 * Follow the positive side from front to back, then the negative side from
 * back to front. Reflection reverses the order of each pair of arcs.
 * A tape adjustment varies fullness while keeping every contact fixed.
 * Concave skin detail belongs to the separate reliefs inside the tape.
 */
export function buildHumanMeasuredWall(
  input: IHumanMeasuredWall,
): Pick<IAutoMovieHumanConicLoft.IFamily, "layout" | "knots" | "values" | "curvatureMatch"> {
  const { stations, front, back, positive, negative, offsets, girths, match } = input;
  const count: number = stations.length;
  if (
    count < 2 ||
    front.length !== count ||
    back.length !== count ||
    (offsets !== undefined &&
      (offsets.front.length !== count || offsets.back.length !== count)) ||
    (girths !== undefined && girths.length !== count)
  )
    throw new Error("Wall measurements need one value per station.");
  for (let i: number = 0; i < count; ++i) {
    const station: number = stations[i]!;
    if (
      !Number.isFinite(station) ||
      (i > 0 && !(station > stations[i - 1]!)) ||
      !(front[i]! > 0 && back[i]! < 0 && Number.isFinite(front[i]! - back[i]!))
    )
      throw new RangeError("Invalid wall station or depth at index " + i);
    if (
      negative === "mirror" &&
      offsets !== undefined &&
      (offsets.front[i] !== 0 || offsets.back[i] !== 0)
    )
      throw new RangeError("A mirrored wall requires sagittal u contacts.");
  }

  function pair(
    arc: IHumanMeasuredArcPair | "ellipse",
  ): [number[], number[], number[]] {
    if (arc === "ellipse") {
      // At 45 degrees an affine quarter circle stands sqrt(2)-1 of
      // the way from the chord midpoint to the tangent intersection.
      // Each half turns through pi/4 in the unit circle before scaling.
      const w: number = Math.cos(Math.PI / 8);
      const rho: number = w / (1 + w);
      return [
        new Array(count).fill(Math.SQRT2 - 1),
        new Array(count).fill(rho),
        new Array(count).fill(rho),
      ];
    }
    const { axial, lateral, median, source } = arc;
    if (median.length !== count)
      throw new RangeError("Missing wall median fullness.");
    for (const value of median)
      if (humanConicSectionClamp(value) !== value)
        throw new RangeError("Invalid wall median fullness.");
    function shoulder(column: readonly number[]): number[] {
      if (column.length !== count)
        throw new RangeError("Missing wall conic shoulder.");
      for (const value of column) {
        const bounded: number = source !== "spline"
          ? humanConicSectionBoundedShoulder(value, 0)
          : humanConicSectionClamp(value);
        if (bounded !== value)
          throw new RangeError("Invalid wall conic shoulder.");
      }
      return [...column];
    }
    const first: number[] = shoulder(axial);
    return [
      [...median],
      first,
      lateral === "equal" ? [...first] : shoulder(lateral),
    ];
  }
  function validate(side: IHumanMeasuredSide): void {
    if (side.contact.length !== count || side.reach.length !== count)
      throw new Error("Incomplete lateral wall measurements.");
    for (let i: number = 0; i < count; ++i)
      if (
        !(side.reach[i]! > 0 && Number.isFinite(side.reach[i]!)) ||
        !(side.contact[i]! > back[i]! && side.contact[i]! < front[i]!)
      )
        throw new RangeError("Invalid lateral wall contact at index " + i);
  }

  validate(positive);
  const layout: IAutoMovieHumanConicSection.ILayout =
    negative === "mirror"
      ? humanConicSectionBilateral(1)
      : humanConicSectionLimb(1);
  let curvatureMatch: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined;
  if (match !== undefined) {
    if (negative === "mirror")
      throw new RangeError("A unilateral match needs independently measured flanks.");
    // Each positive-side median stands one anchor away from its axial
    // contact. Negative-side medians follow the reversed cyclic order.
    const anchors: number = layout.anchors.length;
    const index: number = match.contact === "front" ? 1 : anchors / 2 - 1;
    curvatureMatch = humanCurvatureMatchSpec({
      ...match,
      anchor: match.side === "positive" ? index : anchors - index,
    });
    if (!Number.isFinite(match.endStationMm - match.startStationMm))
      throw new RangeError("A curvature match needs finite stations and span.");
  }
  const [pf, pfU, pfV] = pair(positive.front);
  const [pb, pbU, pbV] = pair(positive.back);
  const values: number[][] = [[...front]];
  if (negative !== "mirror")
    values.push(offsets === undefined ? new Array(count).fill(0) : [...offsets.front]);
  values.push(pf, [...positive.contact], [...positive.reach], pb, [...back]);
  if (negative === "mirror") values.push(pfU, pfV, pbV, pbU);
  else {
    validate(negative);
    const [nb, nbU, nbV] = pair(negative.back);
    const [nf, nfU, nfV] = pair(negative.front);
    values.push(
      offsets === undefined ? new Array(count).fill(0) : [...offsets.back],
      nb,
      [...negative.contact],
      negative.reach.map((v: number): number => -v),
      nf,
      pfU,
      pfV,
      pbV,
      pbU,
      nbU,
      nbV,
      nfV,
      nfU,
    );
  }

  // The four-guide kernel limits contacts near the box's corners. Reject
  // a displaced measurement even if the adjusted tape could still close.
  const prepare: ReturnType<typeof humanConicSectionPrepare> | null =
    negative === "mirror" ? null : humanConicSectionPrepare(layout);
  if (prepare !== null || girths !== undefined) {
    for (let i: number = 0; i < count; ++i) {
      const fields: number[] = values.map((row: number[]): number => row[i]!);
      if (prepare !== null) {
        const section: IAutoMovieViewChain.IInput = prepare(fields).input;
        const { points } = section;
        if (
          points[0]![1] !== fields[1] ||
          points[2]![0] !== fields[3] ||
          points[4]![1] !== fields[7] ||
          points[6]![0] !== fields[9]
        )
          throw new RangeError("Clipped wall contact at station " + stations[i]);
        // Each convex quarter lies outside the chord of its two guides.
        // If the axis lies outside their quadrilateral, only the actual
        // arcs can decide whether a polar chart still exists. A tape
        // solve below already checks this on its initial section.
        if (
          offsets !== undefined &&
          (girths === undefined ||
          girths[i] === null)
        )
          for (let k: number = 0; k < 8; k += 2) {
            const a: AutoMovieVector2Tuple = points[k]!;
            const b: AutoMovieVector2Tuple = points[(k + 2) % 8]!;
            if (a[0] * b[1] > a[1] * b[0]) continue;
            const fault: string | null = AutoMovieGeometryViewChain.of(
              section,
            ).fault;
            if (fault !== null)
              throw new RangeError("Invalid wall at station " + stations[i] + ": " + fault);
            break;
          }
      }
      if (girths === undefined) continue;
      const girth: number | null | undefined = girths[i];
      if (girth === null) continue;
      if (girth === undefined || !(girth > 0 && Number.isFinite(girth)))
        throw new RangeError("Invalid wall girth at station " + stations[i]);
      if (
        match !== undefined &&
        stations[i]! > match.startStationMm &&
        stations[i]! < match.endStationMm
      )
        throw new RangeError("A curvature match would change the measured girth.");
      const closed: readonly number[] = humanNativeGirthClosureSolve(
        fields,
        layout,
        girth,
      ).values;
      for (let k: number = 0; k < values.length; ++k)
        values[k]![i] = closed[k]!;
    }
  }
  return {
    layout,
    ...(curvatureMatch === undefined ? {} : { curvatureMatch }),
    knots: [...stations],
    values,
  };
}
