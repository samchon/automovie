import type { IAutoMovieGarmentSpan } from "@automovie/interface";

import type { ISewingEdge } from "./ISewingEdge";

export interface ISewingRun {
  readonly spans: readonly IAutoMovieGarmentSpan[];
  readonly edges: ISewingEdge[];
  readonly distances: number[];
  readonly breaks: number[];
  readonly samples: Map<number, [ISewingEdge, number]>;
  readonly anchors: Map<number, string>;
}
