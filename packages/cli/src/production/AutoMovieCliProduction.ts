import type {
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckMeasurement,
} from "@automovie/interface";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";

import { AutoMovieCliCapture } from "../capture/AutoMovieCliCapture";
import { AutoMovieCliFile } from "../file/AutoMovieCliFile";
import { readErrorCode } from "../internal/file/readErrorCode";
import { createProductionCheckInputScope } from "../internal/production/check/createProductionCheckInputScope";
import { createProductionCheckMediaHash } from "../internal/production/check/createProductionCheckMediaHash";
import { inspectProductionCheckCapture } from "../internal/production/check/inspectProductionCheckCapture";
import { inspectProductionCheckDelivery } from "../internal/production/check/inspectProductionCheckDelivery";
import { inspectProductionCheckReview } from "../internal/production/check/inspectProductionCheckReview";
import { writeProductionCheckReceipt } from "../internal/production/check/writeProductionCheckReceipt";

const DAMAGED_JSON: unique symbol = Symbol("damaged verification JSON");

/*
 * Failed criterion admission: a blank unit, no bound or reversed bounds.
 */
const INVALID_MEASUREMENT_OUTCOME: IOutcome = {
  state: "failed",
  message:
    "Provide a unit and at least one bound, with the minimum not above the maximum.",
};

/** Public production operations for the CLI. */
export namespace AutoMovieCliProduction {
  /** Input admitted by the production-check operation. */
  export interface IRunCheckInput {
    /** Absolute production directory, resolving inputs and owned observations. */
    readonly root: string;

    /** The installed capture host's environment. */
    readonly env: Readonly<Record<string, string | undefined>>;

    /** Subjects defined by this production. */
    readonly targets: readonly IAutoMovieProductionCheck[];

    /** Explicit workload and optional gate. */
    readonly options: IRunCheckOptions;

    /** Resolve the source hashes used to identify a measurement input. */
    readonly measurementSources?: (
      file: string | undefined,
    ) => ReadonlyMap<string, string>;
  }

  /** The command's target selection, check filter, gate and run mode. */
  export interface IRunCheckOptions {
    /**
     * Target IDs to evaluate, in this order; empty selects the only defined
     * target and refuses when there are several.
     */
    subjects: string[];

    /**
     * Check IDs to evaluate, each of which must exist in a selected target;
     * empty selects every check.
     */
    only: string[];

    /**
     * The verification stage whose named requirements every selected target
     * must define and the report includes even outside `only`; null for no
     * gate.
     */
    require: string | null;

    /**
     * Whether to execute the chosen enabled checks; otherwise only their status
     * is read.
     */
    run: boolean;
  }

  /**
   * Read the source revision recorded by capture and delivery: the production's
   * Git commit with `+changes` when its working tree differs, or `unrecorded`
   * when the folder is not a Git checkout or Git is unavailable.
   */
  export function readRevision(root: string): string {
    try {
      const lines: string[] = execFileSync(
        "git",
        [
          "-C",
          root,
          "status",
          "--porcelain=v2",
          "--branch",
          "--no-ahead-behind",
          "--",
          ".",
        ],
        {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
          windowsHide: true,
        },
      ).split(/\r?\n/u);
      const oidHeader: string = "# branch.oid ";
      const commit: string | undefined = lines
        .find((line: string): boolean => line.startsWith(oidHeader))
        ?.slice(oidHeader.length);
      if (commit === undefined || commit === "(initial)") return "unrecorded";
      return lines.some(
        (line: string): boolean => line !== "" && line[0] !== "#",
      )
        ? `${commit}+changes`
        : commit;
    } catch {
      return "unrecorded";
    }
  }

  /**
   * Evaluate selected targets in declaration order. A status read uses
   * available records and actual bytes. An explicit run executes only the
   * chosen enabled checks and writes a local receipt for each completed
   * measurement or capture refresh. A required stage includes its omitted and
   * unselected required IDs in the same report, so filtering cannot turn
   * missing work into a pass.
   *
   * @param props Production root, admitted command selection and editable
   *   targets.
   * @returns Current results and whether the requested stage is blocked.
   * @throws When target/check IDs or the requested scope are not usable.
   */
  export async function runCheck(
    props: AutoMovieCliProduction.IRunCheckInput,
  ): Promise<IAutoMovieProductionCheck.IReport> {
    const { options, root }: typeof props = props;
    const targets: Map<string, IAutoMovieProductionCheck> = new Map();
    for (const target of props.targets) {
      if (target.id.trim() === "" || targets.has(target.id))
        throw new Error(
          `check needs a unique ID and a check list for each target: ${target.id}.`,
        );
      targets.set(target.id, target);
    }
    if (options.subjects.length === 0 && targets.size > 1)
      throw new Error(
        `Select --subject from: ${[...targets.keys()].join(", ")}.`,
      );
    const selected: readonly string[] =
      options.subjects.length === 0
        ? [...targets.keys()]
        : [...new Set(options.subjects)];
    if (options.require !== null && selected.length === 0)
      throw new Error(
        `Define a verification target before requiring ${options.require}.`,
      );
    const only: Set<string> = new Set(options.only);
    const found: Set<string> = new Set();
    const plans: IRunProductionCheckPlan[] = [];
    for (const id of selected) {
      const target: IAutoMovieProductionCheck | undefined = targets.get(id);
      if (target === undefined)
        throw new Error(`No verification target named ${id}.`);
      const requirements: readonly string[] | undefined =
        options.require === null ||
        !Object.hasOwn(target.required ?? {}, options.require)
          ? undefined
          : target.required?.[options.require];
      if (
        options.require !== null &&
        (requirements === undefined ||
          requirements.length === 0 ||
          requirements.some((name: string): boolean => name.trim() === ""))
      )
        throw new Error(
          `Target ${id} needs named requirements for verification stage ${options.require}.`,
        );
      const seen: Set<string> = new Set();
      for (const check of target.checks) {
        if (
          check.id.trim() === "" ||
          check.title.trim() === "" ||
          check.scope.trim() === "" ||
          seen.has(check.id)
        )
          throw new Error(
            `Target ${id} needs unique check IDs, titles and scopes: ${check.id}.`,
          );
        seen.add(check.id);
        if (only.has(check.id)) found.add(check.id);
      }
      plans.push({ target, requirements });
    }
    for (const id of only)
      if (!found.has(id))
        throw new Error(`No selected verification check named ${id}.`);

    const items: IAutoMovieProductionCheck.IResult[] = [];
    let revision: string | undefined;
    const inputScope: AutoMovieProductionCheckInputScope =
      createProductionCheckInputScope(root);
    const hashMedia: (file: string) => Promise<string> =
      createProductionCheckMediaHash();
    for (const { target, requirements } of plans) {
      const remaining: Set<string> = new Set(requirements);
      for (const check of target.checks) {
        const required: boolean = remaining.delete(check.id);
        const chosen: boolean = only.size === 0 || only.has(check.id);
        if (!chosen && !required) continue;
        const execute: boolean = options.run && chosen;
        let result: IOutcome;
        try {
          result =
            check.enabled === false
              ? {
                  state: "disabled",
                  message: "Enable the check to obtain current evidence.",
                }
              : await evaluate({
                  root,
                  env: props.env,
                  target: target.id,
                  check,
                  execute,
                  inputScope,
                  measurementSources: props.measurementSources,
                  hashMedia,
                  readRevision: (): string =>
                    (revision ??= AutoMovieCliProduction.readRevision(root)),
                });
        } catch (error) {
          result = {
            state: "unobserved",
            message: error instanceof Error ? error.message : String(error),
          };
        }
        items.push({
          target: target.id,
          id: check.id,
          title: check.title,
          scope: check.scope,
          required,
          ...result,
        });
      }
      for (const missing of remaining)
        items.push({
          target: target.id,
          id: missing,
          title: missing,
          scope: options.require ?? "",
          required: true,
          state: "not-run",
          message:
            "Restore the required check or record the changed requirement at its owner.",
        });
    }
    return {
      targets: selected,
      requiredStage: options.require,
      items,
      blocked: items.some(
        (item: IAutoMovieProductionCheck.IResult): boolean =>
          item.required && item.state !== "passed",
      ),
    };
  }

  /**
   * Load a package as the production at `root` resolves it, for optional peers
   * such as render, Vite, Playwright and FFmpeg.
   *
   * @param root The production's folder.
   * @param id The package to load.
   * @returns The package exports typed by T.
   */
  export function loadModule<T = unknown>(
    root: string,
    id: string,
  ): T {
    const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
    try {
      return load(id);
    } catch (error) {
      let resolved: string;
      try {
        resolved = load.resolve(id);
      } catch {
        throw new Error(
          `${id} is not installed in ${root}. Add it to the production's dependencies.`,
          { cause: error },
        );
      }
      throw new Error(`Could not load ${id} at ${resolved}`, { cause: error });
    }
  }
}

/*
 * A scoped result before its identity and stage membership are attached.
 */
type IOutcome = Pick<
  IAutoMovieProductionCheck.IResult,
  "state" | "message" | "evidence"
>;

/*
 * A retained local run and its input identity.
 */
interface IReceipt {
  readonly signature: string;
  readonly outcome: IOutcome;
  readonly measurement?: number;
  readonly recordSha256?: string;
}

/*
 * Lazily resolved boundaries for explicitly named production inputs.
 */
type AutoMovieProductionCheckInputScope = ReturnType<
  typeof createProductionCheckInputScope
>;

/*
 * Read a check's owning evidence or produce an explicit local or capture run.
 */
async function evaluate(props: IEvaluateProps): Promise<IOutcome> {
  const { root, check }: typeof props = props;
  if (check.kind === "delivery")
    return inspectProductionCheckDelivery(check, root, props.hashMedia);
  if (check.kind === "review")
    return inspectProductionCheckReview(check, root, props.hashMedia);
  if (check.kind !== "measure" && check.kind !== "capture")
    throw new Error("Unknown verification check kind.");

  // Retain receipts written before the production command was renamed.
  const file: string = path.join(
    root,
    ".cache",
    "automovie",
    "verify",
    `${digest([props.target, check.id])}.json`,
  );
  const refresh: boolean =
    props.execute && (check.kind === "measure" || check.capture !== undefined);
  const retained: IReceipt | undefined | typeof DAMAGED_JSON = refresh
    ? undefined
    : ((await readJson(file)) as IReceipt | undefined | typeof DAMAGED_JSON);
  if (retained === DAMAGED_JSON)
    return damaged(
      path.relative(root, file),
      "Run check --run for this check to rebuild its receipt.",
    );
  if (check.kind === "measure") {
    const signature: string = await props.inputScope.identify(
      check,
      props.measurementSources,
    );
    if (!props.execute) {
      if (retained === undefined)
        return {
          state: "not-run",
          message: "Run this measurement with check --run.",
        };
      if (retained.signature !== signature)
        return {
          state: "stale",
          message:
            "The criterion or input bytes changed. Run the measurement again.",
        };
      if (typeof retained.measurement !== "number")
        return {
          state: "failed",
          message:
            retained.outcome?.state === "failed" &&
            typeof retained.outcome.message === "string"
              ? retained.outcome.message
              : "Run the measurement to record its observed quantity.",
          evidence: path.relative(root, file),
        };
      return {
        ...measured(check, retained.measurement),
        evidence: path.relative(root, file),
      };
    }
    let outcome: IOutcome = INVALID_MEASUREMENT_OUTCOME;
    let measurement: number | undefined;
    try {
      if (validMeasurementCriterion(check)) {
        measurement = await check.measure(root);
        outcome = measured(check, measurement);
      }
    } catch (error) {
      outcome = {
        state: "failed",
        message: error instanceof Error ? error.message : String(error),
      };
    }
    if (
      (await props.inputScope.identify(check, props.measurementSources)) !==
      signature
    )
      return {
        state: "stale",
        message: "Inputs changed while the measurement ran. Run it again.",
      };
    await writeReceipt(file, {
      signature,
      outcome,
      ...(measurement === undefined ? {} : { measurement }),
    });
    return { ...outcome, evidence: path.relative(root, file) };
  }
  const recordPath: string = path.resolve(root, check.record);
  if (props.execute && check.capture !== undefined) {
    const signature: string = await props.inputScope.identify(check);
    let serializedRecord: string | undefined;
    try {
      await AutoMovieCliCapture.capture({
        root,
        env: props.env,
        args: check.capture,
        expectedRecord: recordPath,
        write: (): void => {},
        recorded: (_file: string, serialized: string): void => {
          serializedRecord = serialized;
        },
      });
    } catch (error) {
      return {
        state: "failed",
        message: error instanceof Error ? error.message : String(error),
      };
    }
    if (serializedRecord === undefined)
      return {
        state: "failed",
        message: `The configured capture did not complete ${check.record}.`,
      };
    if ((await props.inputScope.identify(check)) !== signature)
      return {
        state: "stale",
        message: "Inputs changed during capture. Run it again.",
        evidence: check.record,
      };
    const recordSha256: string = createHash("sha256")
      .update(serializedRecord)
      .digest("hex");
    const outcome: IOutcome = await inspectProductionCheckCapture(
      check,
      JSON.parse(serializedRecord) as unknown,
      root,
      props.hashMedia,
    );
    if ((await AutoMovieCliFile.hash(recordPath)) !== recordSha256)
      return {
        state: "stale",
        message: "Another capture replaced the record. Refresh it again.",
        evidence: check.record,
      };
    await writeReceipt(file, { signature, outcome, recordSha256 });
    return outcome;
  }

  let recordBytes: Buffer;
  try {
    recordBytes = await fs.readFile(recordPath);
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return {
      state: "not-run",
      message: "Capture the scoped subject to write its record.",
      evidence: check.record,
    };
  }
  const record: unknown = parseJson(recordBytes.toString("utf8"));
  if (record === DAMAGED_JSON)
    return damaged(check.record, "Restore its record or refresh this capture.");
  if (retained?.recordSha256 !== undefined) {
    if (
      retained.signature !== (await props.inputScope.identify(check)) ||
      retained.recordSha256 !==
        createHash("sha256").update(recordBytes).digest("hex")
    )
      return {
        state: "stale",
        message:
          "The check, input files or recorded bytes changed. Refresh the capture.",
        evidence: check.record,
      };
  } else {
    const recordedRevision: unknown = (record as { revision?: unknown } | null)
      ?.revision;
    if (
      check.inputs !== undefined ||
      typeof recordedRevision !== "string" ||
      !/^(?:[a-f\d]{40}|[a-f\d]{64})$/u.test(recordedRevision) ||
      (await props.inputScope.checkout()) !==
        (await props.inputScope.project()) ||
      recordedRevision !== props.readRevision()
    )
      return {
        state: "unobserved",
        message:
          "Capture input identity is unknown. Declare the scoped files and refresh through check --run.",
        evidence: check.record,
      };
  }
  return inspectProductionCheckCapture(check, record, root, props.hashMedia);
}

/*
 * Admit the criterion independently of any observed value. These are domain
 * rules of a typed criterion: a unit to report and an interval to judge.
 */
function validMeasurementCriterion(
  check: IAutoMovieProductionCheckMeasurement,
): boolean {
  const { minimum, maximum }: IAutoMovieProductionCheckMeasurement = check;
  return (
    check.unit.trim().length !== 0 &&
    (minimum !== undefined || maximum !== undefined) &&
    (minimum ?? -Infinity) <= (maximum ?? Infinity)
  );
}

/*
 * Derive the status of a measurement under inclusive limits.
 */
function measured(
  check: IAutoMovieProductionCheckMeasurement,
  value: number,
): IOutcome {
  if (!validMeasurementCriterion(check)) return INVALID_MEASUREMENT_OUTCOME;
  const { minimum, maximum }: IAutoMovieProductionCheckMeasurement = check;
  return {
    state:
      value < (minimum ?? -Infinity) || value > (maximum ?? Infinity)
        ? "failed"
        : "passed",
    message: `${value} ${check.unit}. Required ${minimum ?? "−∞"} through ${maximum ?? "∞"} ${check.unit}.`,
  };
}

/*
 * Compact deterministic identity of a serializable definition or receipt key.
 */
function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

/*
 * Read a JSON observation, treating only a missing file as unavailable.
 */
async function readJson(file: string): Promise<unknown> {
  try {
    return parseJson(await fs.readFile(file, "utf8"));
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
}

/*
 * Publish the latest receipt and retain independent first-failure bytes.
 */
function parseJson(contents: string): unknown {
  try {
    return JSON.parse(contents) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) return DAMAGED_JSON;
    throw error;
  }
}

function damaged(evidence: string, recovery: string): IOutcome {
  return {
    state: "unobserved",
    message: `The JSON record is damaged. ${recovery}`,
    evidence,
  };
}

function writeReceipt(file: string, latest: IReceipt): Promise<void> {
  return writeProductionCheckReceipt(
    file,
    `${JSON.stringify(latest)}\n`,
    latest.outcome.state === "failed",
  );
}

interface IRunProductionCheckPlan {
  readonly target: IAutoMovieProductionCheck;
  readonly requirements: readonly string[] | undefined;
}

interface IEvaluateProps {
  readonly root: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly target: string;
  readonly check: IAutoMovieProductionCheck.ICheck;
  readonly execute: boolean;
  readonly inputScope: AutoMovieProductionCheckInputScope;
  readonly measurementSources?: (
    file: string | undefined,
  ) => ReadonlyMap<string, string>;
  readonly hashMedia: (file: string) => Promise<string>;
  readonly readRevision: () => string;
}
