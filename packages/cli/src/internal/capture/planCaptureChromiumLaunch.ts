import type { AutoMovieCliCaptureBackend } from "../../capture/AutoMovieCliCaptureBackend";
import type { AutoMovieCliCaptureTypes } from "../../capture/AutoMovieCliCaptureTypes";

/** Plan the flags and executable for the capture browser. */
export function planCaptureChromiumLaunch(
  backend: AutoMovieCliCaptureBackend,
  env: Readonly<Record<string, string | undefined>>,
): AutoMovieCliCaptureTypes.ChromiumLaunchPlan {
  const chrome: string | undefined = env.CHROME_PATH?.trim();
  return {
    args:
      backend === "software"
        ? ["--use-gl=angle", "--use-angle=swiftshader"]
        : ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"],
    ...(chrome === undefined || chrome === ""
      ? {}
      : { executablePath: chrome }),
    name: backend === "software" ? "swiftshader" : "gpu",
  };
}
