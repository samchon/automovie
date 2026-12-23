import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { RACK_BANDS } from "./RACK_BANDS";
import { RACK_REFERENCE } from "./RACK_REFERENCE";
import { RACK_RESTS } from "./RACK_RESTS";
import { RACK_UNITS } from "./RACK_UNITS";
import { declareRack } from "./declareRack";

type Dimension = AutoMovieArchetypeRack.Dimension;

/** Declare a squat rack. */
export function createRack(
  params: AutoMovieArchetypeRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRack.Affordance, Dimension> {
  const {
    height, width, mass, post, hook, lip, barDiameter, pin, pitch, hole, safety,
    lowest = RACK_RESTS.lowest,
    front = RACK_REFERENCE.front,
    rear = RACK_REFERENCE.rear,
  } = params;
  const band = RACK_BANDS.squat.pin!;
  const pins = params.pins ?? band.maximum + 1;
  const published = statedOrPublished<Dimension>({ pitch: RACK_BANDS.squat.pitch }, RACK_UNITS, { pitch });
  const step = quantity<Dimension>("pitch");
  // @todo Waits for geometry's relation between parts: a hook wider than its bar,
  // uprights kept apart, and hooks and arms that stay above what carries the rack.
  // It replaces the bounds by another dimension and the constraints below.
  return declareRack({
    family: "rack", units: RACK_UNITS, seed,
    fixed: {
      height, width, mass, post, hook, lip, barDiameter, pin, pitch, lowest, front, rear, hole,
      safetyHeight: safety?.height, safetyReach: safety?.reach, safetyThickness: safety?.thickness,
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          squat: {
            bands: { ...published.bands, pin: { ...band, maximum: pins - 1 } },
            limits: published.limits,
          },
        },
      },
    },
    limits: {
      ...authoredLimits<Dimension>(RACK_UNITS, {
        post: "Measured rack and bar dimensions.",
        lip: "Measured rack and bar dimensions.",
        barDiameter: "Measured rack and bar dimensions.",
        mass: "Weighed rack.",
        lowest: "The lowest hole holds a bar over the floor.",
        front: "A foot runs ahead of each upright.",
        rear: "A foot runs behind each upright.",
        ...(hole === undefined ? {} : { hole: "A hook hangs from a hole." }),
        ...(safety === undefined
          ? {}
          : {
              safetyHeight: "A safety arm catches the bar over the floor.",
              safetyReach: "A safety arm reaches under the lifter's bar.",
              safetyThickness: "A safety arm is a bar of metal.",
            }),
      }),
      height: { ...authoredLimit<Dimension>("m", "The posts carry the highest pin."), minimum: "highest", open: undefined },
      width: { ...authoredLimit<Dimension>("m", "Measured rack and bar dimensions."), minimum: "post" },
      hook: { ...authoredLimit<Dimension>("m", "Measured rack and bar dimensions."), minimum: "barDiameter", open: undefined },
    },
    laws: {
      rest: sum(quantity<Dimension>("lowest"), { operator: "*", left: step, right: quantity<Dimension>("pin") }),
      highest: sum(quantity<Dimension>("lowest"), scaled(pins - 1, step)),
      ...(hole === undefined ? { hole: scaled(RACK_REFERENCE.hole, step) } : {}),
    },
    constraints: [
      { terms: { lip: 1, barDiameter: 0.5, lowest: -1 }, maximum: 0, reason: "The hook must clear the floor even on the lowest pin." },
      { terms: { hole: 1, pitch: -1 }, maximum: 0, reason: "Metal stands between two holes." },
      { terms: { hole: 1, post: -1 }, maximum: 0, reason: "A hole lies inside its upright." },
      ...(safety === undefined
        ? []
        : [{
            terms: { safetyHeight: 1, lip: 1, barDiameter: 0.5, rest: -1 }, maximum: 0,
            reason: "The safety arms stand below the hooks.",
          }]),
    ],
  }, params, pins);
}
