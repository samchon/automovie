import type { IAutoMovieModelConstraint } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { DraggedDimension } from "./DraggedDimension";
import type { DraggedKind } from "./DraggedKind";

export const DRAGGED_CONSTRAINTS: Readonly<Record<DraggedKind, readonly IAutoMovieModelConstraint<DraggedDimension>[]>> = {
  plough: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { beamRise: 1, shareDepth: -1, mouldboardHeight: -1 }, minimum: 0, reason: "The beam and the handles pass over the mouldboard." }),
  ],
  harrow: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { height: 1, barHeight: -0.5 }, minimum: 0.01, reason: "The tines hold the frame off the ground." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { length: 1, barWidth: -2 }, minimum: 0.01, reason: "The bars run between the frame's front and rear." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { barWidth: 1, tineDiameter: -1 }, minimum: 0, reason: "A tine goes through its bar." }),
  ],
  log: [],
  sledge: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { width: 1, runnerWidth: -2 }, minimum: 0, reason: "Two runners fit under the bed." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { height: 1, runnerHeight: -1, bedThickness: -1 }, minimum: 0.005, reason: "The bed stands over the runners." }),
  ],
};
