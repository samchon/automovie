import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanHandParent,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanHandParentReadSection } from "./humanHandParentReadSection";

/**
 * Solve actual normal-plane roots and preserve whole scalar/frame jets or
 * explicit coordinate absence.
 */
export function humanHandParentReadLocate(
  parent: IAutoMovieHumanHandParent.IOutput,
  point: AutoMovieVector3Tuple,
): IAutoMovieHumanHandAttachment.ISection | null {
  const roots: number[] = [];
  function residual(station: number): number {
    const frame: Frame = parent.part.axis.at(station);
    return AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, frame.origin),
      AutoMovieGeometryViewAxis.normal(frame),
    );
  }
  for (let index: number = 1; index < parent.stations.length; index++) {
    const before: IAutoMovieHumanHandParent.IOutput["stations"][number] =
      parent.stations[index - 1]!;
    const after: IAutoMovieHumanHandParent.IOutput["stations"][number] =
      parent.stations[index]!;
    const a: number = AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, before.frame.origin),
      before.normal,
    );
    const b: number = AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, after.frame.origin),
      after.normal,
    );
    if (a === 0) roots.push(before.station);
    if (b === 0) roots.push(after.station);
    if (a * b < 0) {
      const root: number | null = AutoMovieGeometryIllinois.root(
        residual,
        before.station,
        after.station,
        1e-9,
        100,
      );
      if (root === null || Math.abs(residual(root)) > 1e-7)
        throw new Error(
          "The actual hand-parent normal-plane root failed its residual",
        );
      roots.push(root);
    }
  }
  let best: IAutoMovieHumanHandAttachment.ISection | null = null;
  let distance: number = Infinity;
  for (const station of roots) {
    const frame: Frame = parent.part.axis.at(station);
    const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      point,
      frame.origin,
    );
    const squared: number = AutoMovieGeometrySolidVector.dot(delta, delta);
    if (squared >= distance) continue;
    const valuesResult = AutoMovieGeometryLoftViewRead.values(
      parent.source,
      station,
    );
    if (!valuesResult.success) throw new Error(humanResultReason(valuesResult));
    const values = valuesResult.value;
    let zero: boolean = false;
    if (!values.extents.every((extent: number): boolean => extent > 0)) {
      const pole: boolean =
        (station === parent.source.domain[0] &&
          (parent.part.pole === "bottom" || parent.part.pole === "both")) ||
        (station === parent.source.domain[1] &&
          (parent.part.pole === "top" || parent.part.pole === "both"));
      if (
        pole &&
        values.extents.every((extent: number): boolean => extent === 0)
      )
        zero = true;
      else
        throw new Error(
          `The actual ${parent.part.name} has a nonpositive non-pole section at ${station} mm: ${JSON.stringify(values.extents)}`,
        );
    }
    const local: [number, number] = [
      AutoMovieGeometrySolidVector.dot(delta, frame.u),
      AutoMovieGeometrySolidVector.dot(delta, frame.v),
    ];
    const angle: number = Math.atan2(local[1], local[0]);
    const phase: number = angle < 0 ? angle + 2 * Math.PI : angle;
    const jets = AutoMovieGeometryLoftViewRead.jets(parent.source, station);
    best = {
      kind: zero ? "pole" : "regular",
      station,
      frame,
      local,
      values,
      jets,
      axisJet: parent.part.axis.jet?.(station) ?? null,
      margin:
        (zero
          ? 0
          : AutoMovieGeometryViewSection.radius(humanHandParentReadSection(values), phase)[0]) -
        Math.hypot(...local),
    };
    distance = squared;
  }
  return best;
}

/**
 * The same actual parent-frame result used by the attachment owner.
 */
type Frame = ReturnType<IAutoMovieViewPart["axis"]["at"]>;
