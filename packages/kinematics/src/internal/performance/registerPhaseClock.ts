import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { readDefence } from "../human-strike/readDefence";
import { preparePhaseClock } from "../phase-clock/preparePhaseClock";
import type { IPhaseRequest } from "./IPhaseRequest";
import { indexBeatCues } from "./indexBeatCues";

/** Default phase durations in seconds for declared human timing keys. */
const DEFAULT_PHASE_SECONDS: Readonly<Record<string, number>> = {
  // Johansson & Westling (1984), Exp Brain Res 56:550: precision grip load phase (0.15 s).
  "grip.load": 0.15,
  // Finger closure on contact after hand arrival.
  "grip.closure": 0.15,
  // Finger opening at grip release.
  "grip.open": 0.2,
  // Hand-over overlap from receiver grip closure to giver release onset.
  "handover.overlap": 0.1,
};

function measure(input: IPhaseRequest): IAutoMovieResult<IPhasePlan, Registry.IRelative<string>, null> {
  const events = input.cues.length ? indexBeatCues(input.cues) : undefined;
  return preparePhaseClock(input.sequence, {
    start: input.start,
    entered: input.entered,
    parameters: input.parameters,
    sizes: input.sizes,
    reaction: (request) => {
      const { performer, action } = request.against;
      const source = input.stimuli?.find((row) => row.performer === performer && row.action === action);
      return source && input.defender ? readDefence(request, input.defender, source) : null;
    },
    quantity: (length) => {
      if (length.type === "default") {
        if (length.load !== undefined) return null;
        return Object.hasOwn(DEFAULT_PHASE_SECONDS, length.key) ? DEFAULT_PHASE_SECONDS[length.key]! : null;
      }
      if (length.type !== "range") return null;
      const proficiency = input.proficiency ?? input.defender?.proficiency;
      if (!proficiency) return null;
      const { range, share = 1 } = length;
      if (share <= 0) return null;
      const s = proficiencyShare(proficiency, range.axis);
      const value = (range.novice + (range.elite - range.novice) * s) * share;
      // Reject arithmetic overflow in interpolated range duration.
      return value >= 0 && !Math3.overflowsBinary64(value) ? value : null;
    },
    beats: (entity, event) => events?.get(`${entity}\0${event}`)?.rows
      ?.filter((cue) => cue.filmSecond >= input.start).map((cue) => cue.filmSecond) ?? null,
    event: (key, name) => {
      const matches: typeof input.prior = input.prior.filter((row) =>
        row.performer === key.performer && row.action === key.action);
      if (matches.length !== 1) return null;
      if (name === undefined) {
        return matches[0]!.decisive
          ?? input.contacts?.find((row) => row.performer === key.performer && row.action === key.action)?.time
          ?? null;
      }
      return matches[0]!.instants.find((instant) => instant.name === name)?.filmSecond ?? null;
    },
  });
}

const definition: Registry.IDefinition<IPhaseRequest, IPhasePlan, string, "content"> = {
  name: "motion.phase", keying: "content",
  execute: (context, { input }) => context.service("motion.time.prepare", measure, input),
};

export function registerPhaseClock(registry: Registry): (
  context: Context,
  key: Extract<Registry.IKey<IPhaseRequest>, { type: "content" }>,
) => ReturnType<typeof measure> {
  return registry.register(definition);
}
