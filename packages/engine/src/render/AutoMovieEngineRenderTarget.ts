import {
  AutoMovieRenderMetric,
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderBudget,
  IAutoMovieRenderContributor,
  IAutoMovieRenderFinding,
  IAutoMovieRenderInventory,
  IAutoMovieRenderTarget,
  IAutoMovieRenderTargetAsset,
  IAutoMovieRenderTargetRenderer,
  IAutoMovieRenderTargetSettings,
  IAutoMovieSemanticMask,
  type IAutoMovieCompareRenderTarget,
  type IAutoMovieEvaluateRenderBudget,
  type IAutoMovieRenderReport,
  type IAutoMovieRenderTargetDrift,
  type IAutoMovieSealRenderTarget,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEnginePicture } from "./AutoMovieEnginePicture";
import { AutoMovieEngineRenderMetrics } from "./AutoMovieEngineRenderMetrics";
import { AutoMovieEngineRenderReportMaxContributors } from "./AutoMovieEngineRenderReportMaxContributors";
import { AutoMovieEngineRenderShadow } from "./AutoMovieEngineRenderShadow";

/** Public operations for Auto Movie Engine Render Target. */
export namespace AutoMovieEngineRenderTarget {
  /**
   * SHA-256 over a UTF-8 string, in pure TypeScript.
   *
   * The engine cannot reach `node:crypto`: the viewer bundles the engine into a
   * browser, so a Node built-in here would break the one consumer that has to
   * agree with the capture path byte for byte. It also cannot reach
   * `SubtleCrypto`, which is asynchronous and unavailable outside a secure
   * context, and a digest that is sometimes a promise is a digest no
   * synchronous evidence path can use.
   *
   * The string is encoded by `utf8Bytes` and digested by `digestBytes`, the
   * FIPS 180-4 algorithm with no variation, so the same text hashes to the same
   * `sha256:` digest as `createHash("sha256")` does on the capture side, and
   * the test suite proves exactly that against Node's implementation rather
   * than against a stored expectation of this code's own output.
   */
  export function autoMovieRenderDigest(text: string): string {
    return AutoMovieEnginePicture.digestAutoMovieBytes(
      Uint8Array.from(AutoMovieEnginePicture.utf8Bytes(text)),
    );
  }

  /**
   * A deterministic 32-bit FNV-1a hash of a string.
   *
   * Used to place a semantic id in the mask palette. FNV-1a rather than the
   * digest above because a palette slot needs a fast, well-distributed integer
   * and not a cryptographic guarantee; the mask's collision handling, not the
   * hash, is what makes the palette exact.
   */
  export function autoMovieRenderHash32(text: string): number {
    let hash: number = 0x811c9dc5;
    const bytes: number[] = AutoMovieEnginePicture.utf8Bytes(text);
    for (const byte of bytes) {
      hash = (hash ^ byte) >>> 0;
      // hash * 16777619 without losing the high bits to float rounding.
      hash =
        (hash +
          ((hash << 1) >>> 0) +
          ((hash << 4) >>> 0) +
          ((hash << 7) >>> 0) +
          ((hash << 8) >>> 0) +
          ((hash << 24) >>> 0)) >>>
        0;
    }
    return hash >>> 0;
  }

  /** Assets shorthand: pair paths with digests already proved elsewhere. */
  export function autoMovieRenderTargetAssets(
    entries: Readonly<Record<string, string>>,
  ): IAutoMovieRenderTargetAsset[] {
    return Object.keys(entries)
      .sort(compareAutoMovieRenderIds)
      .map((path: string): { path: string; digest: string } => ({
        path,
        digest: entries[path]!,
      }));
  }

  /** Read the reported and current digests, for a one-line staleness log. */
  export function autoMovieRenderTargetSummary(
    props: IAutoMovieCompareRenderTarget.IProps,
  ): string {
    const {
      fresh,
      drift,
    }: { fresh: boolean; drift: IAutoMovieRenderTargetDrift[] } =
      compareAutoMovieRenderTarget(props);
    return fresh
      ? `fresh: ${props.report.target.digest}`
      : `stale: report ${props.report.target.digest} against current ${props.current.digest}; ${drift
          .map(
            (entry: IAutoMovieRenderTargetDrift): string =>
              `${entry.field} ${entry.reported} -> ${entry.current}`,
          )
          .join(", ")}`;
  }

  /**
   * Compare two strings by UTF-16 code unit.
   *
   * Relational comparison uses the same code-unit order as the native default
   * string sort, without locale collation. This named comparator also applies
   * that order to ids extracted from records on every host.
   */
  export function compareAutoMovieRenderIds(
    left: string,
    right: string,
  ): number {
    return AutoMovieEngineText.compareCodeUnits(left, right);
  }

  /**
   * Decide whether a report is still evidence about the target in front of you.
   *
   * A budget verdict is a claim about a specific renderer drawing specific
   * bytes at a specific size. Change any of that and the verdict is not
   * conservative, it is wrong in an unknown direction: a smaller shadow map
   * makes a failing report pass and a larger one makes a passing report fail,
   * and neither re-measured anything. So a mismatch is `stale`, never `pass`,
   * and every differing field is named so the drift is actionable instead of
   * mysterious.
   */
  export function compareAutoMovieRenderTarget(
    props: IAutoMovieCompareRenderTarget.IProps,
  ): IAutoMovieCompareRenderTarget.IResult {
    const reported: IAutoMovieRenderTarget = props.report.target;
    const current: IAutoMovieRenderTarget = props.current;
    const drift: IAutoMovieRenderTargetDrift[] = [];
    function compare(field: string, left: unknown, right: unknown): void {
      if (String(left) !== String(right))
        drift.push({ field, reported: String(left), current: String(right) });
    }
    compare("protocol", reported.protocol, current.protocol);
    compare(
      "textureDigest",
      reported.textureDigest ?? "absent",
      current.textureDigest ?? "absent",
    );
    compare("renderer.api", reported.renderer.api, current.renderer.api);
    compare(
      "renderer.vendor",
      reported.renderer.vendor,
      current.renderer.vendor,
    );
    compare(
      "renderer.device",
      reported.renderer.device,
      current.renderer.device,
    );
    for (const key of [
      "width",
      "height",
      "pixelRatio",
      "shadows",
      "shadowType",
      "toneMapping",
      "exposure",
    ] as const)
      compare(`settings.${key}`, reported.settings[key], current.settings[key]);
    const currentAssets: Map<string, string> = new Map(
      current.assets.map(
        (asset: IAutoMovieRenderTargetAsset): [string, string] => [
          asset.path,
          asset.digest,
        ],
      ),
    );
    for (const asset of reported.assets)
      compare(
        `assets["${asset.path}"]`,
        asset.digest,
        currentAssets.get(asset.path) ?? "absent",
      );
    const reportedAssets: Map<string, string> = new Map(
      reported.assets.map(
        (asset: IAutoMovieRenderTargetAsset): [string, string] => [
          asset.path,
          asset.digest,
        ],
      ),
    );
    for (const asset of current.assets)
      if (!reportedAssets.has(asset.path))
        drift.push({
          field: `assets["${asset.path}"]`,
          reported: "absent",
          current: asset.digest,
        });
    drift.sort(
      (
        left: IAutoMovieRenderTargetDrift,
        right: IAutoMovieRenderTargetDrift,
      ): number => compareAutoMovieRenderIds(left.field, right.field),
    );
    return { fresh: drift.length === 0, drift };
  }

  /**
   * Check one inventory against one declared budget and produce the bounded
   * report.
   *
   * The report answers for every metric, always, with one of five outcomes.
   * Four of them are not "pass":
   *
   * - `within`: measured, budgeted, at or below the limit;
   * - `over`: measured, budgeted, above the limit, with the dominant owners and
   *   the exact way back;
   * - `unbudgeted`: measured, but the production declared no limit, so nobody
   *   agreed what large means;
   * - `unsupported`: no analysis exists for what the design declares;
   * - `not-run`: the analysis exists but its input was not supplied.
   *
   * The last two make the whole report `incomplete`. That is the point of them:
   * an artifact whose fluid cost was never computed has not been cleared for
   * fluid cost, and a report that said `within` would be the exact false
   * capability claim this evidence exists to prevent.
   *
   * A budget limit that is negative or fractional is an authoring mistake and
   * throws, rather than becoming a budget that can never be met.
   *
   * An `over` finding names somewhere the author can actually go. The limit is
   * compared against the inventory's own total, frame passes and all, but the
   * dominant-owner ranking is over the owners that hold their own cost; the
   * passes are counted among the owners the report does not name and stated in
   * the recovery as passes. A ranking that let them compete would put the same
   * name first in every production that lights nothing, and that name is a
   * guide pass no production declares.
   */
  export function evaluateAutoMovieRenderBudget(
    props: IAutoMovieEvaluateRenderBudget.IProps,
  ): IAutoMovieRenderReport {
    const {
      inventory,
      budget,
      mask,
      target,
    }: {
      inventory: IAutoMovieRenderInventory;
      budget: IAutoMovieRenderBudget | null;
      mask: IAutoMovieSemanticMask;
      target: IAutoMovieRenderTarget;
      maxContributors?: number;
    } = props;
    const limit: number =
      props.maxContributors ?? AutoMovieEngineRenderReportMaxContributors;
    if (limit < 1)
      throw new Error(
        `render report contributor bound must be at least 1, but was ${limit}`,
      );
    for (const [metric, value] of Object.entries(budget?.limits ?? {}))
      if (value < 0)
        throw new Error(
          `render budget limit for "${metric}" must be at or above zero, but was ${value}`,
        );

    const gaps: Map<AutoMovieRenderMetric, IAutoMovieRenderAnalysisGap> = new Map(
      inventory.gaps.map(
        (
          gap: IAutoMovieRenderAnalysisGap,
        ): [AutoMovieRenderMetric, IAutoMovieRenderAnalysisGap] => [
          gap.metric,
          gap,
        ],
      ),
    );
    const findings: IAutoMovieRenderFinding[] = AutoMovieEngineRenderMetrics.map(
      (
        metric:
          | "triangles"
          | "vertices"
          | "drawCalls"
          | "materials"
          | "textures"
          | "textureBytes"
          | "geometryBytes"
          | "lights"
          | "shadowMaps"
          | "nodes"
          | "instanceSets"
          | "instanceSlots"
          | "instanceChunks"
          | "fluidCells"
          | "fluidParticles",
      ): IAutoMovieRenderFinding =>
        evaluate({ metric, inventory, budget, gap: gaps.get(metric), limit }),
    );
    const status: "within" | "over" | "incomplete" = findings.some(
      (finding: IAutoMovieRenderFinding): boolean => finding.status === "over",
    )
      ? "over"
      : findings.some(
            (finding: IAutoMovieRenderFinding): boolean =>
              finding.status === "unsupported" || finding.status === "not-run",
          )
        ? "incomplete"
        : "within";
    return {
      version: 1,
      protocol: "automovie.render-report.v1",
      tier: budget === null ? "unbudgeted" : budget.tier,
      status,
      findings,
      mask: mask.digest,
      target,
      digest: autoMovieRenderDigest(
        JSON.stringify([
          "automovie.render-report.v1",
          budget === null ? "unbudgeted" : budget.tier,
          status,
          findings.map((finding: IAutoMovieRenderFinding): unknown[] => [
            finding.metric,
            finding.status,
            finding.measured,
            finding.limit,
            finding.excess,
            finding.contributors.map(
              (
                contributor: IAutoMovieRenderContributor,
              ): [string, string, number] => [
                contributor.owner,
                contributor.source,
                contributor.cost,
              ],
            ),
            finding.omittedContributors,
            finding.omittedCost,
            finding.recovery,
          ]),
          mask.digest,
          target.digest,
        ]),
      ),
    };
  }

  /**
   * Seal one render target: the renderer, its settings, and the exact asset
   * bytes a frame will read.
   *
   * The digest hashes explicit-position JSON tuples, so object property order
   * and embedded tabs/newlines do not collapse different renderer/asset fields.
   * Assets are sorted by UTF-16 code unit rather than locale collation.
   *
   * Buffer dimensions, ratio/exposure, shadow policy, nonblank renderer fields,
   * unique asset paths and SHA spellings are admitted here. Closed policy and
   * boolean field shapes are a caller structural-admission premise.
   */
  export function sealAutoMovieRenderTarget(
    props: IAutoMovieSealRenderTarget.IProps,
  ): IAutoMovieRenderTarget {
    const {
      renderer,
    }: {
      renderer: IAutoMovieRenderTargetRenderer;
      settings: IAutoMovieRenderTargetSettings;
      assets: readonly IAutoMovieRenderTargetAsset[];
      textureDigest?: string;
    } = props;
    const settings: ISealRenderTargetSettings = {
      ...props.settings,
      shadowType:
        props.settings.shadowType === "none"
          ? ("none" as const)
          : AutoMovieEngineRenderShadow.normalizeAutoMovieShadowFilter(props.settings.shadowType),
    };
    for (const [field, value] of [
      ["api", renderer.api],
      ["vendor", renderer.vendor],
      ["device", renderer.device],
    ] as const)
      if (value.trim().length === 0)
        throw new Error(`render target renderer.${field} must be non-blank`);
    for (const [field, value] of [
      ["width", settings.width],
      ["height", settings.height],
    ] as const)
      if (value <= 0)
        throw new Error(
          `render target settings.${field} must be a positive integer, but was ${value}`,
        );
    for (const [field, value] of [
      ["pixelRatio", settings.pixelRatio],
      ["exposure", settings.exposure],
    ] as const)
      if (value <= 0)
        throw new Error(
          `render target settings.${field} must be above zero, but was ${value}`,
        );
    if (settings.shadows === (settings.shadowType === "none"))
      throw new Error(
        `render target settings.shadowType "${settings.shadowType}" contradicts shadows=${settings.shadows}`,
      );
    const assets: IAutoMovieRenderTargetAsset[] = [...props.assets].sort(
      (
        left: IAutoMovieRenderTargetAsset,
        right: IAutoMovieRenderTargetAsset,
      ): number => compareAutoMovieRenderIds(left.path, right.path),
    );
    const paths: Set<string> = new Set<string>();
    for (const asset of assets) {
      if (asset.path.trim().length === 0)
        throw new Error("render target asset path must be non-blank");
      if (paths.has(asset.path))
        throw new Error(
          `render target asset "${asset.path}" is declared more than once`,
        );
      paths.add(asset.path);
      if (AutoMovieEngineSha256DigestPattern.test(asset.digest) === false)
        throw new Error(
          `render target asset "${asset.path}" must carry one exact lowercase SHA-256 digest, but carried "${asset.digest}"`,
        );
    }
    if (
      props.textureDigest !== undefined &&
      AutoMovieEngineSha256DigestPattern.test(props.textureDigest) === false
    )
      throw new Error(
        "render target textureDigest must carry one exact lowercase SHA-256 digest",
      );
    const protocol: "automovie.render-target.v1" | "automovie.render-target.v2" =
      props.textureDigest === undefined
        ? "automovie.render-target.v1"
        : "automovie.render-target.v2";
    return {
      protocol,
      ...(props.textureDigest === undefined
        ? {}
        : { textureDigest: props.textureDigest }),
      renderer,
      settings,
      assets,
      digest: autoMovieRenderDigest(
        JSON.stringify([
          protocol,
          [renderer.api, renderer.vendor, renderer.device],
          [
            settings.width,
            settings.height,
            settings.pixelRatio,
            settings.shadows,
            settings.shadowType,
            settings.toneMapping,
            settings.exposure,
          ],
          assets.map((asset: IAutoMovieRenderTargetAsset): string[] => [
            asset.path,
            asset.digest,
          ]),
          props.textureDigest ?? null,
        ]),
      ),
    };
  }

  function evaluate(props: IEvaluateProps): IAutoMovieRenderFinding {
    const {
      metric,
      inventory,
      budget,
      gap,
    }: {
      metric: AutoMovieRenderMetric;
      inventory: IAutoMovieRenderInventory;
      budget: IAutoMovieRenderBudget | null;
      gap: IAutoMovieRenderInventory["gaps"][number] | undefined;
      limit: number;
    } = props;
    const measured: number | null = inventory.totals[metric];
    const declared: number | null = budget?.limits[metric] ?? null;
    const {
      passes,
      ...ranked
    }: {
      contributors: IAutoMovieRenderContributor[];
      omittedContributors: number;
      omittedCost: number;
      passes: { cost: number; dominant: IAutoMovieRenderContributor } | null;
    } = rank(inventory, metric, props.limit);

    if (gap !== undefined)
      return {
        metric,
        status: gap.status,
        measured: null,
        limit: declared,
        excess: 0,
        ...ranked,
        recovery: `${gap.reason}; ${gap.remedy}`,
      };
    if (measured === null)
      // An unmeasured metric with no gap beside it would be an evidence hole
      // nobody declared, so it is reported as one rather than assumed to be zero.
      return {
        metric,
        status: "not-run",
        measured: null,
        limit: declared,
        excess: 0,
        ...ranked,
        recovery: `the inventory reported no value for "${metric}" and declared no reason; measure it or record the gap`,
      };
    if (declared === null)
      return {
        metric,
        status: "unbudgeted",
        measured,
        limit: null,
        excess: 0,
        ...ranked,
        recovery: null,
      };
    if (measured <= declared)
      return {
        metric,
        status: "within",
        measured,
        limit: declared,
        excess: 0,
        ...ranked,
        recovery: null,
      };
    const dominant: IAutoMovieRenderContributor = ranked.contributors[0];
    // What the frame passes add is stated beside the owners rather than among
    // them. Without it the listed costs come up short of the measurement for no
    // reason a reader can see, and the one shadow caster doubling the frame,
    // often the cheapest edit on the page, would go unmentioned once it stopped
    // being ranked as an owner.
    const passed: string =
      passes === null
        ? ""
        : `; a further ${passes.cost} of that total is frame passes redrawing the opaque owners, the largest "${passes.dominant.owner}" at ${passes.dominant.cost}`;
    return {
      metric,
      status: "over",
      measured,
      limit: declared,
      excess: measured - declared,
      ...ranked,
      recovery:
        dominant === undefined
          ? `"${metric}" measures ${measured} against a limit of ${declared}; the inventory attributed none of it to an editable owner, so raise the limit deliberately or reduce the whole scene${passed}`
          : `"${metric}" measures ${measured} against a limit of ${declared}, ${measured - declared} over; the largest owner is "${dominant.owner}" at ${dominant.cost}, edited at ${dominant.source}${passed}`,
    };
  }

  /*
   * The dominant owners of one metric, what the report leaves unnamed, and what
   * the frame passes add.
   *
   * Sorted by cost descending, then by owner id ascending. The tie-break on the
   * id is what makes the list a property of the production rather than of the
   * order the inventory happened to visit owners in, so two runs of the same
   * design produce the same eight names.
   *
   * Ranking and accounting are two questions and one list cannot answer both. A
   * frame pass redraws the geometry the drawable owners already paid for, so its
   * cost is their sum and it can never lose a cost-descending ranking: leaving it
   * in makes the first line of the table a constant, and for the outline pass it
   * makes that line a name no production declares and no author can open. So the
   * ranking is over `own` rows alone, while passes and shared runtime storage
   * stay in the omitted count and the omitted cost. Nothing is dropped: the
   * contributors plus the omitted cost still add up to everything the inventory
   * attributed, and the totals the report checks against a limit are the
   * inventory's own, untouched.
   *
   * The `instanceSlots` and `fluidCells` rankings never had this problem and do
   * not change: a resident cost is allocated once and reused by every pass, so no
   * pass row exists to outrank the drawable that owns it.
   */
  function rank(
    inventory: IAutoMovieRenderInventory,
    metric: AutoMovieRenderMetric,
    limit: number,
  ): IRankResult {
    const totals: Map<string, IAutoMovieRenderContributor> = new Map<
      string,
      IAutoMovieRenderContributor
    >();
    const passes: Map<string, IAutoMovieRenderContributor> = new Map<
      string,
      IAutoMovieRenderContributor
    >();
    const runtime: Map<string, IAutoMovieRenderContributor> = new Map<
      string,
      IAutoMovieRenderContributor
    >();
    for (const entry of inventory.owners) {
      if (entry.metric !== metric) continue;
      const into: Map<string, IAutoMovieRenderContributor> =
        entry.kind === "pass"
          ? passes
          : entry.kind === "runtime"
            ? runtime
            : totals;
      const current: IAutoMovieRenderContributor | undefined = into.get(
        entry.owner,
      );
      if (current === undefined)
        into.set(entry.owner, {
          owner: entry.owner,
          source: entry.source,
          cost: entry.cost,
        });
      else current.cost += entry.cost;
    }
    function order(
      left: IAutoMovieRenderContributor,
      right: IAutoMovieRenderContributor,
    ): number {
      return right.cost - left.cost || compareAutoMovieRenderIds(left.owner, right.owner);
    }
    const ordered: IAutoMovieRenderContributor[] = [...totals.values()].sort(
      order,
    );
    const orderedPasses: IAutoMovieRenderContributor[] = [
      ...passes.values(),
    ].sort(order);
    const passCost: number = orderedPasses.reduce(
      (sum: number, entry: IAutoMovieRenderContributor): number =>
        sum + entry.cost,
      0,
    );
    const runtimeCost: number = [...runtime.values()].reduce(
      (sum: number, entry: IAutoMovieRenderContributor): number =>
        sum + entry.cost,
      0,
    );
    const omitted: IAutoMovieRenderContributor[] = ordered.slice(limit);
    return {
      contributors: ordered.slice(0, limit),
      omittedContributors: omitted.length + orderedPasses.length + runtime.size,
      omittedCost:
        omitted.reduce(
          (sum: number, entry: IAutoMovieRenderContributor): number =>
            sum + entry.cost,
          0,
        ) +
        passCost +
        runtimeCost,
      // A pass that costs nothing is a pass over an empty frame, and naming it
      // would answer a question nobody asked.
      passes:
        passCost === 0 ? null : { cost: passCost, dominant: orderedPasses[0]! },
    };
  }

  interface IEvaluateProps {
    metric: AutoMovieRenderMetric;
    inventory: IAutoMovieRenderInventory;
    budget: IAutoMovieRenderBudget | null;
    gap: IAutoMovieRenderInventory["gaps"][number] | undefined;
    limit: number;
  }

  interface IRankResultPasses {
    cost: number;
    dominant: IAutoMovieRenderContributor;
  }

  interface IRankResult {
    contributors: IAutoMovieRenderContributor[];
    omittedContributors: number;
    omittedCost: number;
    passes: IRankResultPasses | null;
  }

  interface ISealRenderTargetSettings {
    shadowType: "pcf" | "vsm" | "none";
    width: number;
    height: number;
    pixelRatio: number;
    shadows: boolean;
    toneMapping: IAutoMovieRenderTargetSettings["toneMapping"];
    exposure: number;
  }
}
