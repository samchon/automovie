import type { IAutoMovieSoundNodeFilter } from "./IAutoMovieSoundNodeFilter";
import type { IAutoMovieSoundNodeGain } from "./IAutoMovieSoundNodeGain";
import type { IAutoMovieSoundNodeNoise } from "./IAutoMovieSoundNodeNoise";
import type { IAutoMovieSoundNodeOscillator } from "./IAutoMovieSoundNodeOscillator";
import type { IAutoMovieSoundNodeSum } from "./IAutoMovieSoundNodeSum";

/** One node of a sound graph: a source, or what is done to the nodes in it. */
export type AutoMovieSoundNode =
  | IAutoMovieSoundNodeOscillator
  | IAutoMovieSoundNodeNoise
  | IAutoMovieSoundNodeFilter
  | IAutoMovieSoundNodeGain
  | IAutoMovieSoundNodeSum;
