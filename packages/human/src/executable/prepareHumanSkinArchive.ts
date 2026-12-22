import { humanSurfaceFinding } from "../internal/model/humanSurfaceFinding";

/**
 * The capture host's preparation entry for a person's realistic skin.
 *
 * It refuses with the finding every compiler query of that surface returns.
 */
export function prepareHumanSkinArchive(): never {
  const { expected, reason } = humanSurfaceFinding("human.skin");
  throw new Error(`${reason} Expected ${expected}.`);
}
