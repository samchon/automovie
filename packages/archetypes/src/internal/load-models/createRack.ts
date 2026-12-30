import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { RACK_BANDS } from "./RACK_BANDS";
import { RACK_PIN_COUNT } from "./RACK_PIN_COUNT";
import { RACK_REFERENCE } from "./RACK_REFERENCE";
import { RACK_UNITS } from "./RACK_UNITS";
import { declareRack } from "./declareRack";

/** Declare a squat rack. */
export function createRack(
  params: AutoMovieArchetypeRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRack.Affordance, Dimension> {
  const {
    height, width, mass, post, hook, lip, barDiameter, pin, pitch, hole, safety, lowest, front, rear,
  } = params;
  const band = RACK_BANDS.pin;
  const pins = params.pins ?? RACK_PIN_COUNT;
  const last = difference<never>(pins, 1);
  const step = quantity<Dimension>("pitch");
  // The rows below order the author's own hole spacing and safety height.
  // Floor clearance of the hooks across all pins is checked by the compiler
  // through the `pin` slider joint and `above` relation.
  return declareRack(withReference<Dimension>({
    family: "rack", units: RACK_UNITS, seed,
    fixed: {
      height, width, mass, post, hook, lip, barDiameter, pin, pitch, lowest, front, rear, hole,
      safetyHeight: safety?.height, safetyReach: safety?.reach, safetyThickness: safety?.thickness,
    },
    bands: { pin: { ...band, maximum: last } },
    limits: {
      ...authoredLimits<Dimension>(RACK_UNITS, {
        post: "An upright has a thickness.",
        lip: "A hook has a thickness.",
        barDiameter: "The bar on the hooks is round.",
        mass: "The rack has a weight.",
        pitch: "The holes stand one over the other.",
        lowest: "The lowest hole holds a bar over the floor.",
        front: "A foot runs ahead of each upright.",
        rear: "A foot runs behind each upright.",
        hole: "A hook hangs from a hole.",
        ...(safety === undefined
          ? {}
          : {
              safetyHeight: "A safety arm catches the bar over the floor.",
              safetyReach: "A safety arm reaches under the lifter's bar.",
              safetyThickness: "A safety arm is a bar of metal.",
            }),
      }),
      height: { ...authoredLimit<Dimension>("m", "The posts carry the highest pin."), minimum: "highest", open: undefined },
      width: { ...authoredLimit<Dimension>("m", "The two uprights stand apart."), minimum: "post" },
      hook: { ...authoredLimit<Dimension>("m", "The bar lies on the hook."), minimum: "barDiameter", open: undefined },
    },
    laws: {
      rest: sum(quantity<Dimension>("lowest"), { operator: "*", left: step, right: quantity<Dimension>("pin") }),
      highest: sum(quantity<Dimension>("lowest"), scaled(last, step)),
      hole: scaled(HOLE_SHARE, step),
    },
    constraints: [
      { terms: { hole: 1, pitch: -1 }, maximum: 0, reason: "Metal stands between two holes." },
      { terms: { hole: 1, post: -1 }, maximum: 0, reason: "A hole lies inside its upright." },
      ...(safety === undefined
        ? []
        : [{
            terms: { safetyHeight: 1, lip: 1, barDiameter: 0.5, rest: -1 }, maximum: 0,
            reason: "The safety arms stand below the hooks.",
          }]),
    ],
  }, RACK_REFERENCE), params, pins);
}

type Dimension = AutoMovieArchetypeRack.Dimension;

/** Estimated diameter of a hole whose author states none, in distances between two holes. */
const HOLE_SHARE: number = 0.6;
