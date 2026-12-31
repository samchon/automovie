import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SLEEVE_PAIRS } from "./SLEEVE_PAIRS";
import { SLEEVE_SPINS } from "./SLEEVE_SPINS";
import { barSleeves } from "./barSleeves";
import { sleevedBar } from "./sleevedBar";

/**
 * A bent or welded frame between two turning sleeves, whose axis runs along `X` through the
 * origin.
 *
 * The frame weighs what is stated of it, and the sleeves share what it leaves of the bar.
 *
 * @param frame Its rods, and the places where it is held.
 * @param pairs The held places that change sides in a mirror.
 * @param bar The sizes and the weights that every such bar states, metres and kilograms, and
 *   the color of its sleeves.
 */
export function sleevedFrame(
  frame: Required<Pick<IStandingBodies.IBody, "solids" | "sites">>,
  pairs: readonly (readonly [left: string, right: string])[],
  bar: AutoMovieArchetypeSleeve.ILoading &
    Readonly<
      Record<
        | "between" | "collar" | "loadable" | "sleeve"
        | "massKg" | "frameKg",
        IStandingBodies.Measure
      >
    > & { readonly sleeveColor: string },
): IAutoMoviePartAssembly {
  const { leftSleeve, rightSleeve } = barSleeves(
    {
      length: MEASURE.plus(bar.collar, bar.loadable),
      diameter: bar.sleeve,
      collarWidth: bar.collar,
      color: bar.sleeveColor,
      kg: MEASURE.times(0.5, MEASURE.less(bar.massKg, bar.frameKg)),
    },
    bar,
  );
  const { mounts, exports } = sleevedBar(bar.between, leftSleeve, rightSleeve);
  const held = Object.fromEntries(
    Object.keys(frame.sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)]),
  );
  return declareStandingBodies({
    base: "bar",
    bodies: { bar: {} },
    mounts: {
      ...mounts,
      frame: {
        body: "bar",
        part: declareStandingBodies({
          base: "rods",
          bodies: { rods: frame },
          totalKg: bar.frameKg,
        }),
      },
    },
    exports: {
      ...exports,
      ports: { ...held, ...exports?.ports },
      sites: { ...held, ...exports?.sites },
    },
    rig: {
      symmetries: [{
        ...declareMirrorSymmetry([...pairs, ...SLEEVE_PAIRS], SLEEVE_SPINS),
        sameParts: ["leftSleeve", "rightSleeve"],
      }],
    },
  });
}
