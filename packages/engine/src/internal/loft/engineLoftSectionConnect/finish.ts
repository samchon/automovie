import type {
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionConnect,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitted } from "../engineLoftSection/admitted";
import type { Layer } from "./Layer";
import { bounds } from "./bounds";
import { capture } from "./capture";
import { connect } from "./connect";

/**
 * Connect every layer span touching a section source by an explicit law.
 *
 * Returns the chain unchanged when no span changes. Throws when an endpoint
 * cannot be captured.
 */
export function finish(chain: IAutoMovieLoftChain): IAutoMovieLoftChain {
  let spans: IAutoMovieLoftSectionConnect.ISpan[] =
    chain.sectionSpans?.slice() ?? [];
  let changed: boolean = false;
  for (let index: number = 0; index + 1 < chain.layers.length; index++) {
    const a: Layer = chain.layers[index]!;
    const b: Layer = chain.layers[index + 1]!;
    if (a.sectionSource === undefined && b.sectionSource === undefined)
      continue;
    const first: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> = capture(chain, a.y);
    const last: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> = capture(chain, b.y);
    const law: IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan, IAutoMovieGeometryError, null> = connect(
      admitted(first),
      a,
      admitted(last),
      b,
    );
    const span: IAutoMovieLoftSectionConnect.ISpan = admitted(law);
    spans = spans.filter(
      (old: IAutoMovieLoftSectionConnect.ISpan): boolean => {
        const [low, high]: readonly [number, number] = bounds(old);
        if (low === a.y && high === b.y) return false;
        if (low < b.y && high > a.y)
          throw new Error(
            "A changed native boundary overlaps an existing composed span without re-expression.",
          );
        return true;
      },
    );
    spans.push(span);
    changed = true;
  }
  return changed ? { ...chain, sectionSpans: spans } : chain;
}
