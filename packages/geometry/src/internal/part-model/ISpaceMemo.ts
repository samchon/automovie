import type { IAutoMoviePartPlacement, IAutoMoviePartSpace, IAutoMovieTransform } from "@automovie/interface";

interface ICachedChildFrame {
  readonly child: IAutoMoviePartSpace.IChild;
  readonly local: IAutoMovieTransform;
  readonly deps: readonly string[];
  readonly space: IAutoMoviePartSpace;
  readonly subMemo?: ISpaceMemo;
}

interface ICachedPlaceFrame {
  readonly place: IAutoMoviePartPlacement;
  readonly local: IAutoMovieTransform;
  readonly deps: readonly string[];
}

export interface ISpaceMemo {
  readonly space: IAutoMoviePartSpace;
  readonly layout: IAutoMoviePartSpace["layout"];
  readonly children: Map<string, ICachedChildFrame>;
  readonly places: Map<string, ICachedPlaceFrame>;
}
