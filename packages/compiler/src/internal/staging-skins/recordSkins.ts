import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentStretchFit,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";

import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { queryFindings } from "../rig-reading/queryFindings";
import type { ISkinInput } from "./ISkinInput";

/**
 * Make the solved skins of a body over an interval one computation of the session.
 *
 * Reads only the compiled motion (never triggering staging report generation), and
 * projects each body's motion through a backdated per-body record so an edit that
 * leaves one body's motion equal solves no skin of that body again. What the skins
 * of a model are solved by is another record shared across all intervals and bodies.
 * All motion, drawn scene, garment fit and skin-solving findings travel beside the
 * best available tracks.
 */
export function recordSkins(
  records: IAutoMovieCompilerRecords,
  readMotion: (
    context: IAutoMovieCompilerQueryContext,
    input: ICompilationInput,
  ) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>,
  hasFit: (target: string) => boolean = () => false,
): (
  context: IAutoMovieCompilerQueryContext,
  input: ISkinInput,
) => IAutoMovieStagingResult<readonly IAutoMovieSkinTrack[], readonly IAutoMovieSkinTrack[] | null> {
  const follow = records.record<
    Omit<ISkinInput, "model">,
    IAutoMovieStagedMotion,
    AutoMovieStagingFindingKind,
    IAutoMovieStagedMotion | null
  >({
    name: `${NAME}.motion`,
    frozen: true,
    settled: true,
    identity: identify,
    compute(context, { staging, body, interval }) {
      const priorDemand: IAutoMovieStagingDemand | undefined = staging.demand;
      const validEnd: boolean =
        interval.end >= 0 && interval.end < Infinity && interval.end >= interval.start;
      // Always request full link/coordinate coverage for `body` through `interval.end` so an
      // empty, unrelated, partial, or shorter caller demand never turns skin deformation into rest.
      // This request goes straight to the motion record. Keep its normalized zero.
      const horizon: number | undefined = validEnd ? Math.max(0, interval.end) : priorDemand?.horizon;
      const narrowed: ICompilationInput = {
        ...staging,
        demand: {
          ...(priorDemand ?? {}),
          outputs: [{ body }],
          ...(horizon !== undefined ? { horizon } : {}),
        },
      };
      const compiled = readMotion(context, narrowed);
      const errors: readonly SkinFinding[] = compiled.success ? [] : compiled.errors;
      const warnings: readonly SkinFinding[] = compiled.warnings ?? [];
      if (compiled.value === null)
        return nullAnswer(errors, warnings);
      const motion: IAutoMovieStagedMotion = compiled.value;
      const number: number = motion.bodies.findIndex(({ id }) => id === body);
      if (number >= 0) {
        const hasUnreadOverlap: boolean =
          motion.unread?.some(
            (entry) =>
              entry.body === number &&
              (entry.root || entry.coordinates.length > 0) &&
              (interval.start === interval.end
                ? entry.interval.start <= interval.start && interval.start <= entry.interval.end
                : entry.interval.start < interval.end && entry.interval.end > interval.start),
          ) ?? false;
        if (hasUnreadOverlap)
          return nullAnswer(
            [
              ...errors,
              {
                domain: "compiler",
                producer: NAME,
                kind: "unsupported",
                severity: "error",
                segments: ["body"],
                path: "",
                sources: [],
                iterations: [],
                value: body,
                expected: "A staged body whose motion is solved over the requested skin interval",
                reason: `Motion for body "${body}" in ${staging.id} has unread trajectories over [${interval.start}, ${interval.end}] s.`,
                fix: "Solve the target body over the full skin interval before solving skin keys.",
              },
            ],
            warnings,
          );
        return skinAnswer(
          AutoMovieKinematicsSkinKeys.cut({ motion, body: number, interval }),
          errors,
          warnings,
        );
      }
      return nullAnswer(
        [
          ...errors,
          {
            domain: "compiler", producer: NAME, kind: "reference", severity: "error",
            segments: ["body"], path: "", sources: [], iterations: [], value: body,
            expected: "The id of a body that the motion has",
            reason: `The motion of ${staging.id} has no body "${body}". No skin is solved.`,
            fix: "Name a body of the staging that is played.",
            feasible: { kind: "alternatives", values: motion.bodies.map((
              { id },
            ) => id) },
          },
        ],
        warnings,
      );
    },
  });
  const prepare = records.record<
    ISkinInput["model"],
    IDrawnModel,
    AutoMovieStagingFindingKind,
    IDrawnModel | null
  >({
    name: `${NAME}.model`,
    // The solvers of its skins are functions.
    opaque: true,
    borrowable: true,
    compute(context, model) {
      const models = context.request!.model;
      const drawn = models.product(model, { type: "scene" });
      if (drawn.value === null) {
        const { errors, warnings } = queryFindings([drawn]);
        return nullAnswer(errors, warnings);
      }
      const prepared: AutoMovieGeometrySkinKeys.IModel = AutoMovieGeometrySkinKeys.prepareModel(drawn.value);
      // Query the registered stretch-fit product only for declaration kinds that declare it.
      const fitResult = typeof model === "object" && hasFit(model.target)
        ? models.product(model as never, { type: "fit" })
        : null;
      const fit: IAutoMovieGarmentStretchFit | null = fitResult?.value ?? null;
      const { errors, warnings } = queryFindings(
        fitResult ? [drawn, fitResult] : [drawn],
      );
      return skinAnswer(
        {
          model: drawn.value,
          prepared: fit ? AutoMovieGeometrySkinKeys.dressModel(drawn.value, prepared, fit) : prepared,
          ...(fit && { fit }),
        },
        errors,
        warnings,
      );
    },
  });
  return records.record<
    ISkinInput, readonly IAutoMovieSkinTrack[], AutoMovieStagingFindingKind, readonly IAutoMovieSkinTrack[] | null
  >({
    name: NAME,
    frozen: true,
    settled: true,
    identity: (input) => JSON.stringify([identify(input), input.model]),
    compute(context, { model, ...input }) {
      const motion: ReturnType<typeof follow> = follow(context, input);
      const motionErrors: readonly SkinFinding[] = motion.success ? [] : motion.errors;
      const motionWarnings: readonly SkinFinding[] = motion.warnings ?? [];
      if (motion.value === null)
        return nullAnswer(motionErrors, motionWarnings);
      const drawn: ReturnType<typeof prepare> = prepare(context, model);
      const drawnErrors: readonly SkinFinding[] = drawn.success ? [] : drawn.errors;
      const drawnWarnings: readonly SkinFinding[] = drawn.warnings ?? [];
      if (drawn.value === null)
        return nullAnswer(
          [...motionErrors, ...drawnErrors],
          [...motionWarnings, ...drawnWarnings],
        );
      const chosen = AutoMovieKinematicsSkinKeys.choose({
        motion: motion.value,
        body: 0,
        model: drawn.value.model,
        prepared: drawn.value.prepared,
        interval: input.interval,
      });
      const chosenErrors: readonly SkinFinding[] = chosen.success ? [] : chosen.errors;
      const chosenWarnings: readonly SkinFinding[] = chosen.warnings ?? [];
      return skinAnswer(
        chosen.value,
        [...motionErrors, ...drawnErrors, ...chosenErrors],
        [...motionWarnings, ...drawnWarnings, ...chosenWarnings],
      );
    },
  });
}

type SkinFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** A model with what its skins are solved by. The fit lies here so that the session counts what it holds. */
type IDrawnModel = Required<Pick<AutoMovieKinematicsSkinKeys.IProps, "model" | "prepared">> & {
  readonly fit?: IAutoMovieGarmentStretchFit;
};

/** Name under which the session keeps the solved skins. */
const NAME: string = "stagingCompilation.skins";

function skinAnswer<Value>(
  value: Value,
  errors: readonly SkinFinding[],
  warnings: readonly SkinFinding[],
): IAutoMovieStagingResult<Value, Value | null> {
  const beside: { readonly warnings?: readonly SkinFinding[] } =
    warnings.length > 0 ? { warnings } : {};
  return errors.length > 0
    ? { success: false, value, errors, ...beside }
    : { success: true, value, ...beside };
}

function nullAnswer(
  errors: readonly SkinFinding[],
  warnings: readonly SkinFinding[],
): IAutoMovieStagingResult<never, null> {
  return {
    success: false,
    value: null,
    errors,
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}

function identify(
  { staging: { id, scope }, body, interval: { start, end } }: Omit<ISkinInput, "model">,
): string {
  return JSON.stringify([
    scopedDeclarationKey(id, scope),
    body,
    start,
    end,
  ]);
}
