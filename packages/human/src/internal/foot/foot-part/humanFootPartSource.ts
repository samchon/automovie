import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSectionSite,
  IAutoMovieHumanSectionSource,
} from "@automovie/interface";

import { humanConstructionViewDirection } from "../../construction/construction-view/humanConstructionViewDirection";
import { humanConstructionViewPoint } from "../../construction/construction-view/humanConstructionViewPoint";

/**
 * The base site declaration. define owns the final optional dorsal
 * replacement while preserving these complete independent side and plantar
 * sources.
 */
export function humanFootPartSource(
  input: IAutoMovieHumanFootPart.IInput,
): IAutoMovieHumanSectionSource {
  // The chart: u up and v = up x along, so the stations advance along
  // v x u = along (`AutoMovieGeometryViewAxis.straight`). With the toes
  // forward v points to the body's right: medial on the left foot, lateral
  // on the right. The laws give the left foot's edges as up, lateral, down,
  // medial, so the left foot's side edges swap into the chart and the
  // right's, its reflection (J6), stand as given.
  const up: AutoMovieVector3Tuple = [0, 1, 0];
  const v: AutoMovieVector3Tuple = [input.along[2], 0, -input.along[0]];
  const origin: AutoMovieVector3Tuple = [
    input.heel[0],
    input.height,
    input.heel[2],
  ];
  function swap(
    e: [number, number, number, number],
  ): [number, number, number, number] {
    return input.side === "right" ? e : [e[0], -e[3], e[2], -e[1]];
  }
  return {
    name: input.name,
    axis: {
      type: "straight",
      origin: humanConstructionViewPoint(origin),
      u: humanConstructionViewDirection(up),
      v: humanConstructionViewDirection(v),
    },
    sites: input.sites.map(
      (s: {
        site: string;
        law: IAutoMovieHumanFootPart.ISiteLaw;
      }): IAutoMovieHumanSectionSite => ({
        site: s.site,
        station: s.law.share * input.length,
        edges: swap(s.law.edges),
        fullness: s.law.fullness,
        ...(s.law.plantarJet === undefined
          ? {}
          : {
              jets: [
                undefined,
                undefined,
                s.law.plantarJet,
                undefined,
              ] as NonNullable<IAutoMovieHumanSectionSite["jets"]>,
            }),
      }),
    ),
    ...(input.plantarRange === undefined
      ? {}
      : {
          ranges: [
            undefined,
            undefined,
            input.plantarRange,
            undefined,
          ] as NonNullable<IAutoMovieHumanSectionSource["ranges"]>,
        }),
    pole: {
      end: "both",
      bottom: input.poles[0] * input.length,
      top: input.poles[1] * input.length,
    },
    order: input.order,
    samples: input.order,
    gap: input.gap,
  };
}
