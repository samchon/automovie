import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys } from "@automovie/kinematics";

import type { recordCompilation } from "../motion-archive/recordCompilation";
import { queryFindings } from "../rig-reading/queryFindings";
import type { ISkinInput } from "./ISkinInput";

/**
 * Make the solved skins of a body over an interval one computation of the session.
 *
 * What the skins follow in the interval is a computation of its own before it. An edit that
 * leaves it equal, such as one of another body or of a later second, solves no skin again. What
 * the skins of a model are solved by is another one, which all intervals and bodies share.
 */
export function recordSkins(
  records: IAutoMovieCompilerRecords,
  compile: ReturnType<typeof recordCompilation>,
): (
  context: IAutoMovieCompilerQueryContext,
  input: ISkinInput,
) => IAutoMovieStagingResult<readonly IAutoMovieSkinTrack[], readonly IAutoMovieSkinTrack[] | null> {
  const follow = records.record<Omit<ISkinInput, "model">, IAutoMovieStagedMotion, AutoMovieStagingFindingKind>({
    name: `${NAME}.motion`,
    identity: identify,
    compute(context, { staging, body, interval }) {
      const compiled: ReturnType<typeof compile> = compile(context, staging);
      if (compiled.value === null)
        return { success: false, value: null, errors: compiled.success ? [] : compiled.errors };
      const { motion } = compiled.value;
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
          feasible: { kind: "alternatives", values: motion.bodies.map(({ id }) => id) },
        }],
      };
    },
  });
  const prepare = records.record<ISkinInput["model"], IDrawnModel, AutoMovieStagingFindingKind>({
    name: `${NAME}.model`,
    // The solvers of its skins are functions.
    opaque: true,
    compute(context, model) {
      const drawn = context.request!.model.product(model, { type: "scene" });
      // What is wrong with a model that can be drawn is told by its own compile.
      return drawn.value === null
        ? { success: false, value: null, ...queryFindings([drawn]) }
        : {
            success: true,
            value: {
              model: drawn.value,
              prepared: AutoMovieGeometrySkinKeys.prepareModel(drawn.value),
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
            ...drawn.value,
            interval: input.interval,
          })
        : drawn;
    },
  });
}

/** A model with what its skins are solved by. */
type IDrawnModel = Required<Pick<AutoMovieKinematicsSkinKeys.IProps, "model" | "prepared">>;

/** Name under which the session keeps the solved skins. */
const NAME: string = "stagingCompilation.skins";

function identify(
  { staging: { id, scope }, body, interval: { start, end } }: Omit<ISkinInput, "model">,
): string {
  return JSON.stringify([...scope.map((owner) => [owner.type, owner.id]), id, body, start, end]);
}
