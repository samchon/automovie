import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { createDrive } from "./createDrive";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";

/** The drive whose cart holds its crate, so that nothing in it moves by itself. */
export function createHeldDrive(added: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging {
  const drive: IAutoMovieStaging = createDrive(added);
  return {
    ...drive,
    bodies: drive.bodies.map((body) =>
      body.id !== "crate" || body.rig.type !== "rig" ? body : placeBody(body.id, body.rig, { ...body.start, in: onBody("cart") }, true)),
  };
}
