import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

/** What the sizes of each dragged load must leave room for. */
export const DRAGGED_CONSTRAINTS: Readonly<
  Record<
    AutoMovieArchetypeDragged.Kind,
    readonly IAutoMovieModelConstraint<AutoMovieArchetypeDragged.Dimension>[]
  >
> = {
  plough: [
    {
      terms: { beamRise: 1, shareDepth: -1, mouldboardHeight: -1 },
      minimum: 0,
      reason: "The beam and the handles pass over the mouldboard.",
    },
  ],
  harrow: [
    {
      terms: { height: 1, barHeight: -0.5 },
      minimum: 0.01,
      reason: "The tines hold the frame off the ground.",
    },
    {
      terms: { length: 1, barWidth: -2 },
      minimum: 0.01,
      reason: "The bars run between the frame's front and rear.",
    },
    {
      terms: { barWidth: 1, tineDiameter: -1 },
      minimum: 0,
      reason: "A tine goes through its bar.",
    },
  ],
  log: [],
  sledge: [
    {
      terms: { width: 1, runnerWidth: -2 },
      minimum: 0,
      reason: "Two runners fit under the bed.",
    },
    {
      terms: { height: 1, runnerHeight: -1, bedThickness: -1 },
      minimum: 0.005,
      reason: "The bed stands over the runners.",
    },
  ],
};
