import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

import { prepareReadPreparedScalar } from "../../../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanCurve } from "../../../prepared-tracks/prepareHumanCurve";
import type { IAuthoredKeyStroke as IPrepareHumanHandVoiceTimingAuthoredKeyStroke } from "./IAuthoredKeyStroke";

/** Give the key travel and fingertip clearance their separate prepared curves. */
export function prepareAuthoredVoiceKeyStroke(
  from: number,
  attack: number,
  at: number,
  release: number,
  released: number,
  to: number,
): IPrepareHumanHandVoiceTimingAuthoredKeyStroke {
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "stop", time: attack, value: 0 },
    { type: "stop", time: at, value: 1 },
    ...(release > at ? [{ type: "stop", time: release, value: 1 } as const] : []),
    { type: "stop", time: released, value: 0 },
  ];
  const gap: AutoMovieEngineMotionKeyCurve.IKey[] = [
    ...(from < attack ? [{ type: "stop", time: from, value: 1 } as const] : []),
    { type: "stop", time: attack, value: 0 },
    { type: "stop", time: released, value: 0 },
    ...(released < to ? [{ type: "stop", time: to, value: 1 } as const] : []),
  ];
  return {
    keys,
    depth: prepareReadPreparedScalar(
      prepareHumanCurve({ type: "scalar", keys }),
    ),
    gap: prepareReadPreparedScalar(
      prepareHumanCurve({ type: "scalar", keys: gap }),
    ),
  };
}
