import type { AutoMovieHostCommand } from "../../command/AutoMovieHostCommand";

/** Load only the requested production operation and preserve its exit status. */
export async function runHostCommand(
  command: AutoMovieHostCommand.IRequest,
  cwd: string,
  commandDirectory: string,
  describeCliError: (error: unknown) => string,
): Promise<number> {
  if (command.command === "capture") {
    const {
      runCaptureCommand,
    }: typeof import("../capture/runCaptureCommand") = await import(
      "../capture/runCaptureCommand"
    );
    return await runCaptureCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "inspect") {
    const {
      runInspectCommand,
    }: typeof import("../inspect/runInspectCommand") = await import(
      "../inspect/runInspectCommand"
    );
    return await runInspectCommand(
      { args: command.args, root: cwd },
      commandDirectory,
    );
  }
  if (command.command === "doctor") {
    const { runDoctorCommand }: typeof import("../doctor/runDoctorCommand") =
      await import("../doctor/runDoctorCommand");
    return await runDoctorCommand(cwd, command.args, describeCliError);
  }
  if (command.command === "check") {
    const { check }: typeof import("../production/check/check") =
      await import("../production/check/check");
    return await check({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "render") {
    const {
      runRenderCommand,
    }: typeof import("../render/runRenderCommand") = await import(
      "../render/runRenderCommand"
    );
    return await runRenderCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "review") {
    const {
      runReviewCommand,
    }: typeof import("../review/runReviewCommand") = await import(
      "../review/runReviewCommand"
    );
    return await runReviewCommand({
      args: command.args,
      root: cwd,
      env: process.env,
    });
  }
  if (command.command === "physics") {
    const {
      runProductionPhysics,
    }: typeof import("../physics/runProductionPhysics") = await import(
      "../physics/runProductionPhysics"
    );
    const result: Awaited<ReturnType<typeof runProductionPhysics>> =
      await runProductionPhysics(cwd, command.args);
    if (!result.success) {
      console.error(
        JSON.stringify(
          {
            errors: result.errors,
            completed: result.value === null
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
    const {
      runCandidateCommand,
    }: typeof import("../candidate/runCandidateCommand") = await import(
      "../candidate/runCandidateCommand"
    );
    console.log(
      await runCandidateCommand({
        root: cwd,
        args: command.args,
      }),
    );
    return 0;
  }
  if (command.command === "test") {
    const {
      runProductionTests,
    }: typeof import("../testing/runProductionTests") = await import(
      "../testing/runProductionTests"
    );
    return await runProductionTests(cwd, command.args);
  }
  if (command.command === "build") {
    const [{ buildProductionPage }, { loadProductionDependency }]: [
      typeof import("../build/buildProductionPage"),
      typeof import("../production/imports/loadProductionDependency"),
    ] = await Promise.all([
      import("../build/buildProductionPage"),
      import("../production/imports/loadProductionDependency"),
    ]);
    return await buildProductionPage({
      root: cwd,
      args: command.args,
      vite: loadProductionDependency(cwd, "vite"),
    });
  }
  if (command.command === "motion-take") {
    const {
      runMotionTakeCommand,
    }: typeof import("../motionTake/runMotionTakeCommand") = await import(
      "../motionTake/runMotionTakeCommand"
    );
    const result: Awaited<ReturnType<typeof runMotionTakeCommand>> =
      await runMotionTakeCommand({
        root: cwd,
        args: command.args,
      });
    for (const warning of result.warnings ?? []) console.warn(JSON.stringify(warning));
    if (!result.success) {
      for (const error of result.errors) console.error(JSON.stringify(error));
      return 1;
    }
    console.log(result.value);
    return 0;
  }
  throw new Error(`Unsupported production command ${command.command}. Update @automovie/host.`);
}
