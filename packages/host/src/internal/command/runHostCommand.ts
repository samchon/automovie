import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionError,
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IExportCommandOutput } from "../export/IExportCommandOutput";

/** Load only the requested production operation and preserve its exit status. */
export async function runHostCommand(
  command: { command: string; args: string[] },
  cwd: string,
  commandDirectory: string,
  describeCliError: (error: unknown) => string,
): Promise<number> {
  if (command.command === "export") {
    const { runExportCommand } = await import("../export/runExportCommand");
    const output: IExportCommandOutput = await runExportCommand(
      cwd,
      command.args,
    );
    if (output.exitCode === 0) console.log(output.line);
    else console.error(output.line);
    return output.exitCode;
  }
  if (command.command === "capture") {
    const { runCaptureCommand } = await import("../capture/runCaptureCommand");
    return await runCaptureCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "inspect") {
    const { runInspectCommand } = await import("../inspect/runInspectCommand");
    return await runInspectCommand(
      { args: command.args, root: cwd },
      commandDirectory,
    );
  }
  if (command.command === "doctor") {
    const { runDoctorCommand } = await import("../doctor/runDoctorCommand");
    return await runDoctorCommand(cwd, command.args, describeCliError);
  }
  if (command.command === "check") {
    const { check } = await import("../production/check/check");
    return await check({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "render") {
    const { runRenderCommand } = await import("../render/runRenderCommand");
    return await runRenderCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "review") {
    const { runReviewCommand } = await import("../review/runReviewCommand");
    return await runReviewCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "physics") {
    const { runPhysicsCommand } = await import("../physics/runPhysicsCommand");
    const result: IAutoMovieResult<
      string,
      | IAutoMoviePhysicalCoupledTargetError
      | IAutoMoviePhysicalPlaybackError
      | IAutoMoviePhysicalSimulationError,
      IAutoMoviePhysicalSimulation.IPrefix | null
    > = await runPhysicsCommand(cwd, command.args);
    if (!result.success) {
      console.error(
        JSON.stringify(
          {
            errors: result.errors,
            completed:
              result.value === null
                ? null
                : {
                    end: result.value.end,
                    rate: result.value.rate,
                    frames: result.value.frames.length,
                  },
          },
          null,
          2,
        ),
      );
      return 1;
    }
    console.log(result.value);
    return 0;
  }
  if (command.command === "candidate") {
    const { runCandidateCommand } =
      await import("../candidate/runCandidateCommand");
    console.log(
      await runCandidateCommand({
        root: cwd,
        args: command.args,
      }),
    );
    return 0;
  }
  if (command.command === "test") {
    const { runTestCommand } = await import("../testing/runTestCommand");
    return await runTestCommand(cwd, command.args);
  }
  if (command.command === "build") {
    if (command.args.length !== 0)
      throw new Error(
        `automovie build takes no arguments; received ${command.args.map((token: string): string => JSON.stringify(token)).join(" ")}. Set build options in vite.config.ts.`,
      );
    const { AutoMovieHostBuild } =
      await import("../../build/AutoMovieHostBuild");
    const { loadProductionDependency } =
      await import("../production/imports/loadProductionDependency");
    await AutoMovieHostBuild.build({
      root: cwd,
      vite: loadProductionDependency(cwd, "vite"),
    });
    return 0;
  }
  if (command.command === "motion-take") {
    const { runMotionTakeCommand } =
      await import("../motionTake/runMotionTakeCommand");
    const result: IAutoMovieResult<
      string,
      IAutoMovieConstraintError | IAutoMovieMotionError,
      AutoMovieHostMotionTake.IOpenFallback | null
    > = await runMotionTakeCommand({
      root: cwd,
      args: command.args,
    });
    for (const warning of result.warnings ?? [])
      console.warn(JSON.stringify(warning));
    if (!result.success) {
      for (const error of result.errors) console.error(JSON.stringify(error));
      return 1;
    }
    console.log(result.value);
    return 0;
  }
  throw new Error("Unsupported production command.");
}
