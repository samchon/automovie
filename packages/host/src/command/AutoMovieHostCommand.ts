import { CAPTURE_OPTIONS } from "../internal/capture/CAPTURE_OPTIONS";
import { INSPECT_HOST_OPTIONS } from "../internal/inspect/INSPECT_HOST_OPTIONS";
import { MOTION_TAKE_FORMS } from "../internal/motionTake/MOTION_TAKE_FORMS";
import { CHECK_OPTIONS } from "../internal/production/check/CHECK_OPTIONS";
import { RENDER_DRAFT_OPTIONS } from "../internal/render/RENDER_DRAFT_OPTIONS";
import { RENDER_DRAFT_SWITCHES } from "../internal/render/RENDER_DRAFT_SWITCHES";
import { RENDER_OPTIONS } from "../internal/render/RENDER_OPTIONS";
import { REVIEW_OPTIONS } from "../internal/review/REVIEW_OPTIONS";
import { runHostCommand } from "../internal/command/runHostCommand";

/** The production package entry used by the installed launcher. */
export namespace AutoMovieHostCommand {
  /** Parsed name and unmodified tokens for the selected host. */
  export interface IRequest {
    readonly command:
      | "capture"
      | "inspect"
      | "doctor"
      | "check"
      | "render"
      | "review"
      | "physics"
      | "candidate"
      | "test"
      | "build"
      | "motion-take";
    readonly args: string[];
  }

  /** Keep the launcher's help text aligned with the options admitted by each host. */
  export const options: {
    readonly CAPTURE_OPTIONS: readonly string[];
    readonly INSPECT_HOST_OPTIONS: readonly string[];
    readonly MOTION_TAKE_FORMS: readonly string[];
    readonly CHECK_OPTIONS: readonly string[];
    readonly RENDER_DRAFT_OPTIONS: readonly string[];
    readonly RENDER_DRAFT_SWITCHES: readonly string[];
    readonly RENDER_OPTIONS: readonly string[];
    readonly REVIEW_OPTIONS: readonly string[];
  } = {
    CAPTURE_OPTIONS,
    INSPECT_HOST_OPTIONS,
    MOTION_TAKE_FORMS,
    CHECK_OPTIONS: Object.keys(CHECK_OPTIONS),
    RENDER_DRAFT_OPTIONS,
    RENDER_DRAFT_SWITCHES,
    RENDER_OPTIONS,
    REVIEW_OPTIONS,
  };

  /** Run from the production root. The inspector copies the launcher's executable path. */
  export async function run(
    command: IRequest,
    root: string,
    commandDirectory: string,
    describeError: (error: unknown) => string,
  ): Promise<number> {
    return runHostCommand(command, root, commandDirectory, describeError);
  }
}
