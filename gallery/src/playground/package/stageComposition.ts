import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStagingCondition,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { IPlaygroundStaging } from "../structures/IPlaygroundStaging";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { stageActs } from "./stageActs";
import { stageBodies } from "./stageBodies";
import { stagedGround } from "./stagedGround";

/**
 * Turn the plain data of a composition into one staging.
 *
 * It knows no scene and no act. What cannot be staged is left out with a finding, and the rest is
 * staged, so a composition with one wrong number still shows everything else.
 *
 * @param id The id of the staging.
 * @param expects What the scene demands of the finished motion.
 * @param compiler Prepares the models of the bodies.
 */
export function stageComposition(
  id: string,
  composition: IPlaygroundStaging,
  expects: readonly IAutoMovieStagingCondition[],
  compiler: AutoMovieCompiler,
): IStagedComposition {
  const { statements = [], seconds } = composition;
  const placed = stageBodies(composition, compiler, LOCATION);
  const acted = stageActs(composition.acts, { type: "instant", id: "opens" }, LOCATION);
  return {
    staging: {
      type: "staging", id, location: LOCATION,
      bodies: placed.bodies.some((body) => body.id === stagedGround.ID) ? placed.bodies : [stagedGround(LOCATION), ...placed.bodies],
      statements: [
        momentAt("opens", 0), ...(seconds === undefined ? [] : [momentAt("closes", seconds)]),
        ...statements, ...acted.groups, ...expects,
      ],
      // A held place may be wrong by 5 mm, and a moment by a twentieth part of a frame at 50 per second.
      tolerance: { distance: 0.005, angle: 1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      // Surfaces that nothing joins sink into each other by less than 2 mm.
      clearance: { margin: 0, tolerance: 0.002 },
      ...(seconds === undefined ? {} : { end: { type: "instant", id: "closes" } }),
    },
    declarations: placed.declarations,
    acts: acted.acts,
    findings: [...placed.findings, ...acted.findings],
    omitted: [...placed.omitted, ...acted.omitted],
  };
}

const LOCATION: IAutoMovieCompilerLocation = { file: "gallery/src/playground/package/stageComposition.ts", line: 1, column: 1 };

function momentAt(id: string, second: number): IAutoMovieStagingInstant {
  return { type: "instant", id, location: LOCATION, at: { type: "second", second } };
}
