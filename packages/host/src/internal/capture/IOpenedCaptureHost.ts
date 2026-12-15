import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliChromium } from "../../capture/IAutoMovieCliChromium";
import type { AutoMovieCliPage } from "../../page/AutoMovieCliPage";

/** Holds capture host resources and the context needed for each subject. */
export interface IOpenedCaptureHost {
  render: AutoMovieCliCaptureHost.IRender;
  backend: string;
  root: string;
  timeout: number;
  supersample?: 1 | 2;
  browser: IAutoMovieCliChromium.IBrowser;
  page: AutoMovieCliPage.IServeDrawPageHandle;
  observe: AutoMovieCliCaptureHost.Observer | undefined;
}
