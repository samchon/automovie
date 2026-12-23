import type { AutoMovieCompiler } from "@automovie/compiler";

import type { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import type { AutoMovieHostPage } from "../../page/AutoMovieHostPage";

/** Holds capture host resources and the context needed for each subject. */
export interface IOpenedCaptureHost {
  render: AutoMovieHostCaptureSession.IRender;
  backend: string;
  root: string;
  timeout: number;
  supersample?: number;
  browser: IAutoMovieHostChromium.IBrowser;
  page: AutoMovieHostPage.IServeDrawPageHandle;
  observe: AutoMovieHostCaptureSession.Observer | undefined;
  compiler?: AutoMovieCompiler;
}
