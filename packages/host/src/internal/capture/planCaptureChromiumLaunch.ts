import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";
import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";

/** Plan the flags and executable for the capture browser. */
export function planCaptureChromiumLaunch(
  backend: AutoMovieHostCaptureBackend,
  env: Readonly<Record<string, string | undefined>>,
): AutoMovieHostCapture.IChromiumLaunchPlan {
  const chrome: string | undefined = env.CHROME_PATH?.trim();
  return {
    args:
      backend === "gpu"
        ? ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"]
        : ["--use-gl=angle", "--use-angle=swiftshader"],
    ...(chrome === undefined || chrome === ""
      ? {}
      : { executablePath: chrome }),
    name: backend === "gpu" ? "gpu" : "swiftshader",
  };
}
