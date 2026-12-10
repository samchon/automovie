import * as fs from "node:fs";
import * as path from "node:path";

import type { AutoMovieCommand } from "../../command/AutoMovieCommand";
import { CLI_USAGE } from "./CLI_USAGE";
import { describeCliError } from "./describeCliError";
import { readCliArguments } from "./readCliArguments";
import { readCliPackageVersion } from "./readCliPackageVersion";

/** Dispatch a CLI invocation and report its exit status. */
export async function runCliCommand(argv: readonly string[], commandDirectory: string): Promise<number> {
  /*
   * The `automovie` CLI entry. `argv` is the full process vector; its first two
   * positions (executable and script) are skipped.
   *
   * Each command loads its own modules when it runs, as Vite's CLI imports a
   * command's chunk inside its action, so `help`, `version` and the scaffold
   * commands never load the SDK the production hosts use.
   *
   * - `help` and `version` write to stdout; the version is read from this package's
   *   `package.json`.
   * - `create` writes a single production, or with `--workspace` a workspace root,
   *   into the directory resolved against the working directory. The name is the
   *   typed `--name`, else derived from the target's basename; for the working
   *   directory itself the terminal is asked, offering `automovie-examples`,
   *   which is used without asking when no terminal is attached.
   * - `add` fills missing scaffold catalog entries in the working directory's
   *   `pnpm-workspace.yaml` and writes a production into
   *   `movies/<family>/<directory>`. Its name is `--name` or the npm-safe name
   *   derived from the directory segment.
   * - `capture` runs the capture command in the working directory as the
   *   production, resolving to its status: 1 when a cell was not drawn.
   * - `inspect` runs the inspect command in the working directory, serving the
   *   inspector page until the process is interrupted.
   * - `check` reads the production's check module and prints the selected
   *   checks' observations, executing them with `--run`, resolving to 1 when
   *   a stage that `--require` gates has a required check that did not pass.
   * - `render` runs the render command in the working directory as the
   *   production, resolving to 0 once the video is written.
   * - `review` runs the review command, resolving to 1 when the recorded page
   *   reported a script error.
   * - `physics`, `candidate` and `motion-take` run their command in the
   *   working directory and print its JSON result: the playback archive's
   *   manifest, the candidate record's path and outcome or the rating, and
   *   the motion take, with its anchor poses when opened.
   * - `test` runs the production's tests in the working directory, resolving to
   *   1 when a test failed.
   * - `build` bundles the page with the working directory's own Vite, resolving
   *   to 0 once the bundle is written.
   *
   * Resolves to the process exit code, 0 after queuing the requested stdout text
   * or 1 after queuing a caught error's message, its distinct causes and
   * aggregated errors without stacks. Writing stderr can itself throw. The
   * executable assigns the result to `process.exitCode` so queued output can
   * drain.
   * Parameter argv: The full process vector.
   * Returns: The exit code.
   */
  try {
    const command: AutoMovieCommand = readCliArguments(argv.slice(2));
    if (command.command === "help") {
      process.stdout.write(CLI_USAGE);
      return 0;
    }
    if (command.command === "version") {
      process.stdout.write(`${readCliPackageVersion(commandDirectory)}\n`);
      return 0;
    }
    if (command.command === "capture") {
      const { runCaptureCommand } = await import("../capture/runCaptureCommand");
      return await runCaptureCommand({
        args: command.args,
        root: process.cwd(),
        env: process.env,
      });
    }
    if (command.command === "inspect") {
      const { runInspectCommand } = await import("../inspect/runInspectCommand");
      return await runInspectCommand(
        { args: command.args, root: process.cwd() },
        commandDirectory,
      );
    }
    if (command.command === "check") {
      const { check } = await import("../production/check/check");
      return await check({
        args: command.args,
        root: process.cwd(),
        env: process.env,
      });
    }
    if (command.command === "render") {
      const { runRenderCommand } = await import("../render/runRenderCommand");
      return await runRenderCommand({
        args: command.args,
        root: process.cwd(),
        env: process.env,
      });
    }
    if (command.command === "review") {
      const { runReviewCommand } = await import("../review/runReviewCommand");
      return await runReviewCommand({
        args: command.args,
        root: process.cwd(),
        env: process.env,
      });
    }
    if (command.command === "physics") {
      const { runProductionPhysics } = await import(
        "../physics/runProductionPhysics"
      );
      console.log(await runProductionPhysics(process.cwd(), command.args));
      return 0;
    }
    if (command.command === "candidate") {
      const { runCandidateCommand } = await import(
        "../candidate/runCandidateCommand"
      );
      console.log(
        await runCandidateCommand({
          root: process.cwd(),
          args: command.args,
        }),
      );
      return 0;
    }
    if (command.command === "test") {
      const { runProductionTests } = await import(
        "../testing/runProductionTests"
      );
      return await runProductionTests(process.cwd(), command.args);
    }
    if (command.command === "build") {
      const [{ buildProductionPage }, { loadProductionDependency }] =
        await Promise.all([
          import("../build/buildProductionPage"),
          import("../production/imports/loadProductionDependency"),
        ]);
      return await buildProductionPage({
        root: process.cwd(),
        args: command.args,
        vite: loadProductionDependency(process.cwd(), "vite"),
      });
    }
    if (command.command === "motion-take") {
      const { runMotionTakeCommand } = await import(
        "../motionTake/runMotionTakeCommand"
      );
      console.log(
        await runMotionTakeCommand({
          root: process.cwd(),
          args: command.args,
        }),
      );
      return 0;
    }
    const { writeScaffold } = await import("../scaffold/writeScaffold");
    if (command.command === "add") {
      const root: string = process.cwd();
      if (!fs.existsSync(path.join(root, "pnpm-workspace.yaml")))
        throw new Error(
          `add runs at an AutoMovie workspace root, and ${root} has no pnpm-workspace.yaml; create one with automovie create <directory> --workspace.`,
        );
      const [{ deriveScaffoldProjectName }, { readInstalledProjectName }] =
        await Promise.all([
          import("../scaffold/deriveScaffoldProjectName"),
          import("../scaffold/readInstalledProjectName"),
        ]);
      const directory: string = path.join(
        root,
        "movies",
        command.family,
        command.directory,
      );
      process.stdout.write(
        writeScaffold(
          directory,
          {
            kind: "workspace-production",
            name:
              command.name ??
              readInstalledProjectName(directory) ??
              deriveScaffoldProjectName(command.directory),
          },
          command.force,
          path.join(root, "pnpm-workspace.yaml"),
        ),
      );
      return 0;
    }

    // Create: a typed, installed or derived name, else the terminal's answer
    // for the working directory itself.
    const [{ selectScaffoldProjectName }, { promptScaffoldProjectName }] =
      await Promise.all([
        import("../scaffold/selectScaffoldProjectName"),
        import("../scaffold/promptScaffoldProjectName"),
      ]);
    process.stdout.write(
      writeScaffold(
        path.resolve(process.cwd(), command.directory),
        {
          kind: command.workspace ? "workspace" : "production",
          name:
            selectScaffoldProjectName({
              directory: command.directory,
              cwd: process.cwd(),
              ...(command.name === undefined ? {} : { name: command.name }),
            }) ?? (await promptScaffoldProjectName()),
        },
        command.force,
      ),
    );
    return 0;
  } catch (error) {
    process.stderr.write(describeCliError(error));
    return 1;
  }
}
