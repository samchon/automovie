import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

/**
 * A catch keeps a joint of a thing at a value: the act `<body> <joint> waits` where something
 * moves it later, else `<body> <joint> stays`.
 *
 * @param span From which moment, the begin when absent, and until which one, the end when absent.
 */
export function jointKept(body: string, of: string, value: number, { from = STAGE_START, until = null }: { readonly from?: IAutoMovieInstantReference; readonly until?: IAutoMovieInstantReference | null } = {}): IAutoMovieStagingGroup {
  if (until === null) return AutoMovieMotionPosture.show({ id: `${body} ${of} stays`, location: here(), from, bends: [{ coordinate: { body, of }, value }], arrives: 0, lasts: null });
  const values: readonly [IAutoMovieStagingValue] = [{ of, value }];
  return AutoMovieMotionPosture.play({ id: `${body} ${of} waits`, location: here(), from, body, pace: { type: "keyed" }, keys: [{ when: 0, values }, { when: until, values }] });
}
