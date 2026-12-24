import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation, IAutoMovieStagingCondition } from "@automovie/interface";

import type { IPlaygroundStaging } from "../structures/IPlaygroundStaging";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { stageActs } from "./stageActs";
import { stageBodies } from "./stageBodies";
import { stagedGround } from "./stagedGround";
import { stagingOf } from "./stagingOf";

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
    staging: stagingOf({
      id, location: LOCATION, opens: "opens", ...(seconds === undefined ? {} : { closes: { id: "closes", second: seconds } }),
      bodies: placed.bodies.some((body) => body.id === stagedGround.ID) ? placed.bodies : [stagedGround(LOCATION), ...placed.bodies],
      statements: [...statements, ...acted.groups, ...expects],
    }),
    declarations: placed.declarations,
    acts: acted.acts,
    findings: [...placed.findings, ...acted.findings],
    omitted: [...placed.omitted, ...acted.omitted],
  };
}

const LOCATION: IAutoMovieCompilerLocation = { file: "gallery/src/playground/package/stageComposition.ts", line: 1, column: 1 };
