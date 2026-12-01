import {
  AutoMovieTemplateScaffold,
  type IAutoMovieTemplateScaffoldProps,
} from "@automovie/template";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { AutoMovieCliBuild } from "../build/AutoMovieCliBuild";
import { AutoMovieCliCandidate } from "../candidate/AutoMovieCliCandidate";
import { AutoMovieCliCapture } from "../capture/AutoMovieCliCapture";
import { AutoMovieCliInspect } from "../inspect/AutoMovieCliInspect";
import { AutoMovieCliMotionTake } from "../motionTake/AutoMovieCliMotionTake";
import { AutoMovieCliPhysics } from "../physics/AutoMovieCliPhysics";
import { AutoMovieCliProduction } from "../production/AutoMovieCliProduction";
import { check } from "../production/internal/check";
import { AutoMovieCliRender } from "../render/AutoMovieCliRender";
import { AutoMovieCliReview } from "../review/AutoMovieCliReview";
import { AutoMovieCliScaffold } from "../scaffold/AutoMovieCliScaffold";
import { AutoMovieCliTest } from "../testing/AutoMovieCliTest";
import type { AutoMovieCommand } from "./AutoMovieCommand";

const USAGE: string = `automovie: scaffold an automovie project, and capture, render and review it

Usage:
  npx automovie create <directory> [--workspace] [--name <name>] [--force]
  pnpm automovie add <shorts|series>/<name> [--name <name>] [--force]
  automovie capture --module <file> [--props <json>] [--backend software|gpu] [--out <dir>] [--resume] [<request>]
  automovie capture --file <video> [--out <dir>] [<request>]
  automovie capture --retained <record> --record-sha256 <hex> --frames <first>:<end> --subject <name>
                    (--projection-key <key> | --video-sha256 <hex> --stream <n>) [--view <v>] [--pass <p>] [--limit <n>]
  automovie capture --review-rate <n>[/<d>] --review-frames <first>:<last> [--decisive <a>:<b>,...]
  automovie inspect --module <file> [--props <json>] [--port <n>] [<request>]
  automovie check [--module <file>] [--subject <id>] [--only <check>] [--run] [--require <stage>] [--json]
  automovie render --module <file> [--subject <name>] [--props <json>] [--out <dir>] [--backend software|gpu]
  automovie review --url <inspector address> --seconds <s> [--out <dir>]
  automovie review --file <video> (--at <s> | --from <s> --to <s>) --note <text> [--out <dir>]
  automovie review --mark <review.json> [--file <video>] [--out <dir>]
  automovie physics <input-module.ts> <output.amphys> [maximum-bytes]
  automovie motion-take <save|open|branch> <source-module> <artifact> [output-seconds] [entry] [before|after]
  automovie candidate <open|present|request|complete|rate> [options]
  automovie test [--include <term...>] [--exclude <term...>]
  automovie build

Commands:
  create          A single production, or with --workspace a pnpm workspace
                  root for movies/shorts, movies/series and packages.
  add             From a workspace root, a production at movies/<family>/<name>:
                  shorts run brief -> screenplay, series the long route.
  capture         In a production, draw the subjects a module offers in headless
                  Chromium, or take a video file's own frames, into stills,
                  contact sheets and record.json. Needs @automovie/render, vite
                  and playwright-core in the production, and FFmpeg for --file.
  inspect         In a production or package, serve the inspector page over the
                  subjects a module offers and print its address, whose query
                  is the request. Needs @automovie/render, @automovie/viewer,
                  react, react-dom and vite there; Ctrl+C stops it.
  check           Read selected production observations or run their declared
                  checks. --require gates an adopted stage.
  render          In a production, draw every frame of one subject through the
                  draw page in headless Chromium and encode film.mp4 with
                  render-report.json. Needs what capture needs, and FFmpeg.
  review          Record real-time playback of the running inspector page as a
                  video with playback.json. Needs playwright-core and
                  Playwright's ffmpeg (npx playwright-core install ffmpeg).
  physics         Precompute a playback archive from a production input module.
  motion-take     Save, open or branch a source-bound motion take.
  candidate       Record or summarize a production's first delivery candidates.
  test            In a production, run the exported test_ functions of
                  test/features/**/test_*.ts; --include and --exclude select
                  files by basename substring.
  build           In a production, bundle its page with its own Vite and
                  vite.config.ts, adding the SDK's bundling options (ES2022,
                  strictRequires). Needs vite in the production.

Options:
  --workspace     Create a pnpm workspace root instead of a single production.
  --name          Package name; create asks for one when the target is the
                  current directory, and add defaults to the directory name.
  --force         Install into a non-empty directory. Replaces AutoMovie's
                  AGENTS.md and .agents/, writes missing files and keeps
                  every other existing file.
  --module        capture, inspect, render: the module whose subjects(props)
                  the page draws.
  --port          inspect: the port to serve on; default a free port.
  --props         capture, inspect, render: a JSON file the module's subjects(props) is
                  called with; default null.
  --file          capture: an encoded video file instead of a subject.
  --backend       capture, render: software (SwiftShader, the default) or gpu.
  --timeout-ms    capture, render: budget per browser navigation, subject
                  preparation or draw call (default 120000 ms).
  --resume        capture --module: reuse the stills an interrupted capture of
                  the same plan and source proved; draw the rest.
  --checkpoint-dir       render: retain and verify native draw frames here.
  --checkpoint-identity  render: paired lowercase SHA-256 of the exact inputs.
  --out           capture: the folder; default media/capture/<subject>.
                  render: default media/automovie/<subject>/videos.
                  review: default media/automovie/review.
  --url           review: the running inspector page's address.
  --seconds       review: wall-clock seconds of Inspector playback recorded.
  --at            review: point in film seconds, or select --from and --to.
  --mark          review: reopen exact source bytes or rebind with --file and a new time.
  --reviewer      review: with --decision accepted|needs-repair and --viewed still|playback|listening,
                  explicitly record the named reviewer's decision. Use --at for a still,
                  or --from and --to for playback or listening.
  <request>       capture, inspect: --subject, --at, --from, --to, --rate, --events,
                  --views, --passes, --marks, --label, --round, --compare and
                  every other key of the capture request grammar; render takes
                  --subject alone, the subject rendered, default the only one.
  -h, --help      Show this help as a standalone request.
  -v, --version   Print the version as a standalone request.
`;

/** Parse and run the installed `automovie` command. */
export namespace AutoMovieCliCommand {
  /**
   * Parse the tokens after the executable and script.
   *
   * An empty list requests help. `-h` and `--help` request help, and `-v` and
   * `--version` request the version. Each flag must be the only token.
   *
   * `create` admits one nonblank directory and accepts `--workspace`, `--force`
   * and `--name <name>` once each. `add` admits one `shorts/<directory>` or
   * `series/<directory>` target and accepts `--force` and `--name <name>` once
   * each. Options may appear before or after the target. A name token must be
   * nonblank and begin with a character other than a hyphen. The scaffold
   * validates the name during execution.
   *
   * Production commands return a fresh array of the remaining tokens in order,
   * including an empty array when no tokens remain. Each operation validates
   * those tokens during execution.
   *
   * @param args Command tokens without the executable and script.
   * @returns A request discriminated by its command.
   * @throws Error for an unknown command, extra tokens after a standalone flag,
   *   or a refused create or add request.
   */
  export function readArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    if (args.length === 0) return { command: "help" };
    const [command, ...rest]: readonly string[] = args;
    if (command === "-h" || command === "--help")
      return standalone(command, rest, { command: "help" });
    if (command === "-v" || command === "--version")
      return standalone(command, rest, { command: "version" });
    if (command === "create")
      return AutoMovieCliScaffold.readCreateArguments(rest);
    if (command === "add") return AutoMovieCliScaffold.readAddArguments(rest);
    if (command === "capture") return { command: "capture", args: [...rest] };
    if (command === "inspect") return { command: "inspect", args: [...rest] };
    if (command === "render") return { command: "render", args: [...rest] };
    if (command === "review") return { command: "review", args: [...rest] };
    if (command === "check") return { command: "check", args: [...rest] };
    if (command === "physics") return { command: "physics", args: [...rest] };
    if (command === "candidate") return { command: "candidate", args: [...rest] };
    if (command === "test") return { command: "test", args: [...rest] };
    if (command === "build") return { command: "build", args: [...rest] };
    if (command === "motion-take")
      return { command: "motion-take", args: [...rest] };
    throw new Error(
      `Unknown command ${JSON.stringify(command)}. See automovie --help.`,
    );
  }

  /**
   * Run one CLI request using a full process argument vector.
   *
   * Help and version write to standard output. Create writes a production or
   * workspace at the resolved target. If its name is omitted, a target other
   * than the working directory gets a derived name. For the working directory
   * itself, an interactive terminal is asked and an unattended run uses
   * `automovie-examples`. Add requires `pnpm-workspace.yaml` in the working
   * directory, completes its missing catalog entries and writes the production
   * to `movies/<family>/<directory>`. A failed file write can leave a catalog
   * update and earlier files in place. With `--force` into a non-empty
   * target, create and add replace only AutoMovie's `AGENTS.md` and
   * `.agents/`, write missing files and keep every other existing file, such
   * as `vite.config.ts`, `package.json` and `PROJECT.md`.
   *
   * Capture, inspect, render, review and check run from the current working
   * directory. Inspect serves its page until stopped. Review can record the
   * Inspector or save and reopen a file-bound review. Check reads observations.
   * Use `--run` to execute selected checks and `--require` to require the named
   * stage. Physics writes a prepared simulation archive. Motion-take saves,
   * opens or branches a motion take. Candidate records or summarizes delivery
   * reviews. Test runs the production's exported `test_` functions under
   * `test/features/`. Build bundles the production's page with its own Vite
   * and the SDK's bundling options.
   *
   * The returned status is 0 for a successful dispatch and 1 for failed
   * captures, Inspector playback script errors, a blocked requested check
   * stage, a failed test or a caught command failure. A caught failure goes to
   * standard error as a message and distinct cause messages. The executable
   * uses the return value as `process.exitCode`.
   *
   * @param argv Full process vector starting with the executable and script.
   * @returns The command's exit status.
   * @throws If formatting a failure or writing its report throws, the returned
   *   promise rejects.
   */
  export async function run(argv: readonly string[]): Promise<number> {
    /*
     * The `automovie` CLI entry. `argv` is the full process vector; its first two
     * positions (executable and script) are skipped.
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
     * - `capture` runs `AutoMovieCliCapture.capture` in the working directory as the
     *   production, resolving to its status: 1 when a cell was not drawn.
     * - `inspect` runs `AutoMovieCliInspect.inspect` in the working directory,
     *   serving the inspector page until the process is interrupted.
     * - `render` runs `AutoMovieCliRender.render` in the working directory as the
     *   production, resolving to 0 once the video is written.
     * - `review` runs `AutoMovieCliReview.review`, resolving to 1 when the recorded page
     *   reported a script error.
     * - `test` runs `AutoMovieCliTest.run` in the working directory as the
     *   production, resolving to 1 when a test failed.
     * - `build` runs `AutoMovieCliBuild.build` with the working directory's own
     *   Vite, resolving to 0 once the bundle is written.
     *
     * `create` and `add` take their files from `AutoMovieTemplateScaffold.create`
     * and refuse a non-empty target without `--force`. With it they replace only
     * AutoMovie's shipped instructions, write missing files and keep every other
     * existing file; an existing `pnpm-workspace.yaml` gains only missing catalog
     * entries. On success they list the written and kept files relative to the
     * target, then the next steps. A failed write stops there and leaves the files
     * already written.
     *
     * Resolves to the process exit code, 0 after queuing the requested stdout text
     * or 1 after queuing a caught error's message and distinct `cause` objects'
     * messages without stacks. A repeated cause ends the chain. Reading or
     * stringifying an unusual thrown value, or writing stderr, can itself throw.
     * The executable assigns the result to `process.exitCode` so queued output can
     * drain.
     * Parameter argv: The full process vector.
     * Returns: The exit code.
     */
    try {
      const command: AutoMovieCommand = AutoMovieCliCommand.readArguments(
        argv.slice(2),
      );
      if (command.command === "help") {
        process.stdout.write(USAGE);
        return 0;
      }
      if (command.command === "version") {
        process.stdout.write(`${packageVersion()}\n`);
        return 0;
      }
      if (command.command === "capture")
        return await AutoMovieCliCapture.capture({
          args: command.args,
          root: process.cwd(),
          env: process.env,
        });
      if (command.command === "inspect")
        return await AutoMovieCliInspect.inspect({
          args: command.args,
          root: process.cwd(),
        });
      if (command.command === "check")
        return await check({
          args: command.args,
          root: process.cwd(),
          env: process.env,
        });
      if (command.command === "render")
        return await AutoMovieCliRender.render({
          args: command.args,
          root: process.cwd(),
          env: process.env,
        });
      if (command.command === "review")
        return await AutoMovieCliReview.review({
          args: command.args,
          root: process.cwd(),
          env: process.env,
        });
      if (command.command === "physics") {
        console.log(await AutoMovieCliPhysics.run(process.cwd(), command.args));
        return 0;
      }
      if (command.command === "candidate") {
        console.log(
          await AutoMovieCliCandidate.run({
            root: process.cwd(),
            args: command.args,
          }),
        );
        return 0;
      }
      if (command.command === "test")
        return await AutoMovieCliTest.run(process.cwd(), command.args);
      if (command.command === "build") {
        // Vite's CommonJS entry warns once per load; the command loads it on purpose.
        process.env.VITE_CJS_IGNORE_WARNING = "true";
        return await AutoMovieCliBuild.build({
          root: process.cwd(),
          args: command.args,
          vite: AutoMovieCliProduction.loadModule(process.cwd(), "vite"),
        });
      }
      if (command.command === "motion-take") {
        console.log(
          await AutoMovieCliMotionTake.run({
            root: process.cwd(),
            args: command.args,
          }),
        );
        return 0;
      }
      if (command.command === "add") {
        const root: string = process.cwd();
        if (!fs.existsSync(path.join(root, "pnpm-workspace.yaml")))
          throw new Error(
            `add runs at an AutoMovie workspace root, and ${root} has no pnpm-workspace.yaml; create one with automovie create <directory> --workspace.`,
          );
        write(
          path.join(root, "movies", command.family, command.directory),
          {
            kind: "workspace-production",
            name:
              command.name ??
              AutoMovieCliScaffold.deriveProjectName(command.directory),
          },
          command.force,
          path.join(root, "pnpm-workspace.yaml"),
        );
        return 0;
      }

      // Create: a typed or derived name, else the terminal's answer for the working directory itself.
      write(
        path.resolve(process.cwd(), command.directory),
        {
          kind: command.workspace ? "workspace" : "production",
          name:
            AutoMovieCliScaffold.selectProjectName({
              directory: command.directory,
              cwd: process.cwd(),
              ...(command.name === undefined ? {} : { name: command.name }),
            }) ?? (await AutoMovieCliScaffold.promptProjectName()),
        },
        command.force,
      );
      return 0;
    } catch (error) {
      process.stderr.write(describeError(error));
      return 1;
    }
  }
}

/*
 * Admit a standalone flag only when no other argument follows it.
 */
function standalone(
  flag: string,
  rest: readonly string[],
  request: AutoMovieCommand,
): AutoMovieCommand {
  if (rest.length !== 0) throw new Error(`${flag} must be the only argument.`);
  return request;
}

/*
 * Write one created installation into `directory`, then list the written and
 * kept files and the next steps. A non-empty directory is refused unless
 * `force` is set.
 *
 * Only AutoMovie's shipped instructions (`AutoMovieTemplateScaffold.isInstruction`)
 * replace an existing file. Every other existing file, configuration included,
 * belongs to the project and is kept; a missing one is written, as Nx devkit's
 * `generateFiles` does with `OverwriteStrategy.KeepExisting`. An existing
 * `pnpm-workspace.yaml` only gains the catalog entries it lacks, keeping its
 * pins.
 */
function write(
  directory: string,
  props: IAutoMovieTemplateScaffoldProps,
  force: boolean,
  workspaceFile?: string,
): void {
  const files: Record<string, string> = AutoMovieTemplateScaffold.create(props);
  if (
    force === false &&
    fs.existsSync(directory) &&
    fs.readdirSync(directory).length !== 0
  )
    throw new Error(
      `${directory} is not empty; pass --force to write into it, keeping its existing files except AutoMovie's AGENTS.md and .agents/.`,
    );
  if (workspaceFile !== undefined) completeCatalogs(workspaceFile);
  const written: string[] = [];
  const kept: string[] = [];
  for (const [relative, content] of Object.entries(files)) {
    const file: string = path.join(directory, relative);
    if (
      AutoMovieTemplateScaffold.isInstruction(relative) === false &&
      fs.existsSync(file)
    ) {
      if (relative === "pnpm-workspace.yaml" && completeCatalogs(file))
        written.push(relative);
      else kept.push(relative);
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    written.push(relative);
  }
  process.stdout.write(
    `Scaffolded ${written.length} files into ${directory}\n\n` +
      written.map((relative: string): string => `  ${relative}`).join("\n") +
      (kept.length === 0
        ? ""
        : `\n\nKept ${kept.length} existing project files\n\n` +
          kept.map((relative: string): string => `  ${relative}`).join("\n")) +
      AutoMovieCliScaffold.renderNextSteps(directory, props.kind),
  );
}

/*
 * Replace an incomplete catalog atomically and report whether the file
 * changed. A concurrent updater or editor leaves this invocation free to
 * retry.
 */
function completeCatalogs(file: string): boolean {
  const target: string = fs.realpathSync(file);
  const source: string = fs.readFileSync(target, "utf8");
  const next: string = AutoMovieTemplateScaffold.renderWorkspace({
    type: "complete",
    directory: path.dirname(file),
    source,
  });
  if (next === source) return false;
  const pending: string = `${target}.${randomUUID()}.tmp`;
  const descriptor: number = fs.openSync(
    pending,
    "wx",
    fs.statSync(target).mode,
  );
  let renamed: boolean = false;
  try {
    try {
      fs.writeFileSync(descriptor, next);
    } finally {
      fs.closeSync(descriptor);
    }
    const current: string = fs.readFileSync(target, "utf8");
    if (current === next) return true;
    if (current !== source)
      throw new Error(`${file} changed during install. Run the command again.`);
    fs.renameSync(pending, target);
    renamed = true;
  } finally {
    if (!renamed) fs.unlinkSync(pending);
  }
  return true;
}

/*
 * This package's version, read at runtime from the package root's `package.json`
 * (`require`, not an `import`, so it stays outside `rootDir`). `__dirname`
 * resolves to `src/command/internal` under ttsx and `lib/command/internal` when published; the file sits three
 * level up in both.
 */
function packageVersion(): string {
  const manifest: IAutoMovieCliManifest = require(
    path.join(__dirname, "..", "..", "..", "package.json"),
  );
  return manifest.version;
}

/*
 * The field of this package's `package.json` the command reads.
 */
interface IAutoMovieCliManifest {
  /*
   * The package's version, as `npm` publishes it.
   */
  version: string;
}

/*
 * One stderr block: the error's message, then each distinct cause value's
 * message on its own `caused by:` line. Values outside `Error` are stringified
 * and end the chain. Repeated object identity or primitive value stops
 * traversal; getters and string conversion can throw.
 */
function describeError(error: unknown): string {
  const lines: string[] = [];
  const seen: Set<unknown> = new Set();
  let current: unknown = error;
  while (current !== undefined && seen.has(current) === false) {
    seen.add(current);
    const message: string =
      current instanceof Error ? current.message : String(current);
    lines.push(lines.length === 0 ? message : `  caused by: ${message}`);
    current = current instanceof Error ? current.cause : undefined;
  }
  return `${lines.join("\n")}\n`;
}
