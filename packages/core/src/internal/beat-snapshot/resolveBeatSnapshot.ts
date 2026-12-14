import type {
  IAutoMovieBeatEndState,
  IAutoMovieResolveBeatProps,
} from "@automovie/interface";

import { prepareBeatSnapshot } from "./prepareBeatSnapshot";

export function resolveBeatSnapshot(
  props: IAutoMovieResolveBeatProps,
  instant: number,
): IAutoMovieBeatEndState {
  const prepared = prepareBeatSnapshot(props);
  if (!prepared.success) throw new Error(prepared.errors[0]!.reason);
  return prepared.value.sample(instant);
}
