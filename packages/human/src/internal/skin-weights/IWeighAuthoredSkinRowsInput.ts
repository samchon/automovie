import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanBodySkinInput } from "./IHumanBodySkinInput";
import type { IHumanSkinRings } from "./IHumanSkinRings";

/** Input for direct anatomical-region body skin weighting. */
export interface IWeighAuthoredSkinRowsInput {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly palette: readonly string[];
  readonly rest: readonly IAutoMovieResolvedBone[];
  readonly parents: ReadonlyMap<string, string | null>;
  readonly helpers: readonly IHumanHelper[];
  readonly given: ReadonlyMap<string, string>;
  readonly ends: ReadonlyMap<string, readonly IAutoMovieVector3[]>;
  readonly branches?: ReadonlyMap<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  >;
  readonly held: ReadonlyMap<number, number>;
  readonly rings?: IHumanSkinRings;
  readonly holds?: readonly import("./IHumanSkinHold").IHumanSkinHold[];
  readonly plates: Int32Array;
  readonly owners: readonly string[];
  readonly coordinates: ArrayLike<number>;
  readonly partners?: Int32Array;
  readonly bones?: IHumanBodySkinInput["bones"];
  readonly jointAxes?: IHumanBodySkinInput["jointAxes"];
  readonly restFrames?: IHumanBodySkinInput["restFrames"];
}
