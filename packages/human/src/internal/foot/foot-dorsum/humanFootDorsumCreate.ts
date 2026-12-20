import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewOutline,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanFootDorsum,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Replace the misinterpreted ankle-cut roof and its globally coupled natural
 * jets. Actual ankle contacts, the clinical half-length height and retained
 * forward named heights form one new natural dorsal source. Its intervening
 * function changes; lateral/medial outlines are never resampled here.
 */
export function humanFootDorsumCreate(
  input: IAutoMovieHumanFootDorsum.IInput,
): IAutoMovieViewPart.IOutline {
  const bottom: number = input.part.stations[0]!;
  const top: number = input.part.stations.at(-1)!;
  const originalResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(input.part.front.positive, {
      bottom,
      top,
    });
  if (!originalResult.success)
    throw new Error(humanResultReason(originalResult));
  const original: IAutoMovieViewOutline.IOutline = originalResult.value;
  const knots: IAutoMovieViewPart.IKnot[] = [
    { site: "bottom pole", station: bottom, value: 0 },
  ];
  for (const [index, point] of input.ankle.points.entries()) {
    const station: number = AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, input.heel),
      input.along,
    );
    if (station <= knots.at(-1)!.station || station >= input.length / 2)
      throw new Error(
        "Actual ankle sagittal contacts must rise between heel and half foot length",
      );
    knots.push({
      site:
        index === 0 ? "ankle posterior contact" : "ankle anterior contact",
      station,
      value: point[1] - input.height,
    });
  }
  knots.push({
    site: "published dorsum at half length",
    station: input.length / 2,
    value: input.arch - input.height,
  });
  for (const knot of original.knots.filter(
    (value: IAutoMovieViewPart.IKnot): boolean =>
      value.station >= 0.55 * input.length,
  )) {
    knots.push({
      site: knot.site,
      station: knot.station,
      value: knot.value,
    });
  }
  return { knots, parameter: original.parameter };
}
