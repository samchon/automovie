import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieGarmentStretchFit,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";

import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { queryFindings } from "../rig-reading/queryFindings";
import type { ISkinInput } from "./ISkinInput";

/**
 * Make the solved skins of a body over an interval one computation of the session.
 *
 * Reads only the compiled motion (never triggering staging report generation), and
 * projects each body's motion through a backdated per-body record so an edit that
 * leaves one body's motion equal solves no skin of that body again. What the skins
 * of a model are solved by is another record shared across all intervals and bodies.
 */
export function recordSkins(
  records: IAutoMovieCompilerRecords,
  readMotion: (
    context: IAutoMovieCompilerQueryContext,
    input: ICompilationInput,
  ) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>,
): (
  context: IAutoMovieCompilerQueryContext,
  input: ISkinInput,
) => IAutoMovieStagingResult<readonly IAutoMovieSkinTrack[], readonly IAutoMovieSkinTrack[] | null> {
  const follow = records.record<Omit<ISkinInput, "model">, IAutoMovieStagedMotion, AutoMovieStagingFindingKind>({
    name: `${NAME}.motion`,
    identity: identify,
    compute(context, { staging, body, interval }) {
      const compiled = readMotion(context, staging);
      if (compiled.value === null)
        return { success: false, value: null, errors: compiled.success ? [] : compiled.errors };
      const motion: IAutoMovieStagedMotion = compiled.value;
      const number: number = motion.bodies.findIndex(({ id }) => id === body);
      if (number >= 0)
        return {
          success: true,
          value: AutoMovieKinematicsSkinKeys.cut({ motion, body: number, interval }),
        };
      return {
        success: false,
        value: null,
        errors: [{
          domain: "compiler", producer: NAME, kind: "reference", severity: "error",
          segments: ["body"], path: "", sources: [], iterations: [], value: body,
          expected: "The id of a body that the motion has",
          reason: `The motion of ${staging.id} has no body "${body}". No skin is solved.`,
          fix: "Name a body of the staging that is played.",
          feasible: { kind: "alternatives", values: motion.bodies.map((
            { id },
          ) => id) },
        }],
      };
    },
  });
  const prepare = records.record<ISkinInput["model"], IDrawnModel, AutoMovieStagingFindingKind>({
    name: `${NAME}.model`,
    // The solvers of its skins are functions.
    opaque: true,
    compute(context, model) {
      const models = context.request!.model;
      const drawn = models.product(model, { type: "scene" });
      // What is wrong with a model that can be drawn is told by its own compile.
      if (drawn.value === null)
        return { success: false, value: null, ...queryFindings([drawn]) };
      const prepared: AutoMovieGeometrySkinKeys.IModel = AutoMovieGeometrySkinKeys.prepareModel(drawn.value);
      // The garments of a dressing settle on the skin that wears them.
      const fit: IAutoMovieGarmentStretchFit | null = typeof model === "object" && model.target === "dressing"
        ? models.product({ ...model, target: "dressing" }, { type: "fit" }).value : null;
      return {
        success: true,
        value: {
          model: drawn.value,
          prepared: fit ? AutoMovieGeometrySkinKeys.dressModel(drawn.value, prepared, fit) : prepared,
          ...(fit && { fit }),
        },
      };
    },
  });
  return records.record<
    ISkinInput, readonly IAutoMovieSkinTrack[], AutoMovieStagingFindingKind, readonly IAutoMovieSkinTrack[] | null
  >({
    name: NAME,
    identity: (input) => JSON.stringify([identify(input), input.model]),
    compute(context, { model, ...input }) {
      const motion: ReturnType<typeof follow> = follow(context, input);
      if (!motion.success) return motion;
      const drawn: ReturnType<typeof prepare> = prepare(context, model);
      return drawn.success
        ? AutoMovieKinematicsSkinKeys.choose({
            motion: motion.value,
            body: 0,
            model: drawn.value.model,
            prepared: drawn.value.prepared,
            interval: input.interval,
          })
        : drawn;
    },
  });
}

/** A model with what its skins are solved by. The fit lies here so that the session counts what it holds. */
type IDrawnModel = Required<Pick<AutoMovieKinematicsSkinKeys.IProps, "model" | "prepared">> & {
  readonly fit?: IAutoMovieGarmentStretchFit;
};

/** Name under which the session keeps the solved skins. */
const NAME: string = "stagingCompilation.skins";

function identify(
  { staging: { id, scope }, body, interval: { start, end } }: Omit<ISkinInput, "model">,
): string {
  return JSON.stringify([
    ...scope.map((owner) => [owner.type, owner.id]),
    id,
    body,
    start,
    end,
  ]);
}
