import type {
  IAutoMovieDesignScaleCandidate,
  IAutoMovieDesignSourceFrame,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import { VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON } from "./VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON";

export function validateDesignSourceFrame(
  frame: IAutoMovieDesignSourceFrame,
  path: string,
  collector: IAutoMovieViolationAppendSink.IDirectionRangeRotationText,
): void {
  if (frame.page < 1)
    collector.push(
      "range",
      `${path}.page`,
      `source frame page must be >= 1, but was ${frame.page}`,
      frame.page,
    );
  if (frame.level !== null && frame.level.trim() === "")
    collector.push(
      "type",
      `${path}.level`,
      "source frame level must be null or non-blank",
      frame.level,
    );
  for (const axis of ["width", "height"] as const)
    if (frame.bounds[axis] <= 0)
      collector.push(
        "range",
        `${path}.bounds.${axis}`,
        `source frame ${axis} must be > 0, but was ${frame.bounds[axis]}`,
        frame.bounds[axis],
      );
  for (const axis of ["x", "y"] as const) {
    const limit: number =
      axis === "x" ? frame.bounds.width : frame.bounds.height;
    const value: number = frame.anchor[axis];
    if (value < 0 || value > limit)
      collector.push(
        "range",
        `${path}.anchor.${axis}`,
        `source frame anchor ${axis} must lie inside the frame bounds, but was ${value}`,
        value,
      );
  }
  const scaleIds: Set<string> = collectDeclaredIds(
    frame.scaleCandidates,
    `${path}.scaleCandidates`,
    "scale candidate",
    collector,
  );
  frame.scaleCandidates.forEach(
    (candidate: IAutoMovieDesignScaleCandidate, index: number): void => {
      const candidatePath: string = `${path}.scaleCandidates[${index}]`;
      if (candidate.metersPerUnit <= 0)
        collector.push(
          "range",
          `${candidatePath}.metersPerUnit`,
          `scale candidate metersPerUnit must be > 0, but was ${candidate.metersPerUnit}`,
          candidate.metersPerUnit,
        );
      collector.range(
        `${candidatePath}.confidence`,
        candidate.confidence,
        0,
        1,
        "scale candidate confidence",
      );
      collector.nonEmpty(
        `${candidatePath}.basis`,
        candidate.basis,
        "scale basis",
      );
    },
  );
  if (frame.scale !== null && !scaleIds.has(frame.scale))
    collector.push(
      "type",
      `${path}.scale`,
      `settled scale "${frame.scale}" names no recorded scale candidate; leave it null while the scale is unknown`,
      frame.scale,
    );
  collector.direction(`${path}.axisX`, frame.axisX, "frame x axis");
  collector.direction(`${path}.axisY`, frame.axisY, "frame y axis");
  collector.direction(`${path}.up`, frame.up, "frame up");
  if (frame.north !== null)
    collector.direction(`${path}.north`, frame.north, "frame north");
  const axisXLength: number = Math.hypot(
    frame.axisX.x,
    frame.axisX.y,
    frame.axisX.z,
  );
  const axisYLength: number = Math.hypot(
    frame.axisY.x,
    frame.axisY.y,
    frame.axisY.z,
  );
  if (
    axisXLength > VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON &&
    axisYLength > VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON &&
    Math.abs(
      dot(
        scale(frame.axisX, 1 / axisXLength),
        scale(frame.axisY, 1 / axisYLength),
      ),
    ) >
      1 - VALIDATE_DESIGN_SOURCE_FRAME_AXIS_EPSILON
  )
    collector.push(
      "type",
      `${path}.axisY`,
      "frame x and y axes must span a plane, but they are parallel",
      frame.axisY,
    );
  if (frame.transform !== null)
    AutoMovieEngineValidation.validateTransformScalars({
      transform: frame.transform,
      path: `${path}.transform`,
      label: "source frame transform",
      collector,
    });
}
