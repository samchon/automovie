import type { IAutoMovieVector3 as Source } from "../../../interface/src/geometry/primitive/IAutoMovieVector3.ts";
import type { IAutoMovieVector3 as Emitted } from "../../../interface/lib/index";
import type { IAutoMovieVector3 as SourceAlias } from "@automovie/interface/src/geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieVector3 as EmittedAlias } from "@automovie/interface/lib/index";
import { AutoMovieCliScaffold } from "automovie/lib/index";

export type PrivateInputs = [Source, Emitted, SourceAlias, EmittedAlias, typeof AutoMovieCliScaffold];
