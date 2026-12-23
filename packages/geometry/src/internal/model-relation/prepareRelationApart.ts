import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationThing } from "./IRelationThing";
import { relationMetres } from "./relationMetres";
import { relationMotion } from "./relationMotion";

/**
 * Prepare how far two things are from keeping a distance, over any pose.
 *
 * The signed separation of their nearest solids answers. Inside one another it
 * is the least move that parts them, so the missing distance is the move that
 * a repair needs.
 */
export function prepareRelationApart(
  first: IRelationThing, second: IRelationThing, distance: number,
): (pose: ILinePose) => IRelationMiss {
  interface ICores {
    readonly body: IRelationBody;
    readonly cores: readonly ISeparationCore[];
  }
  const [a, b]: readonly ICores[][] = [first, second].map(({ bodies }) =>
    bodies.map((body) => ({ body, cores: body.shapes.map(prepareSeparationCore) })));
  const work: ISeparationWorkspace = createSeparationWorkspace([...a!, ...b!].flatMap(({ cores }) => cores));
  const read: ISeparation = createSeparation();
  return (pose: ILinePose): IRelationMiss => {
    const places: readonly Float64Array[] = b!.map(({ body }) => placement(body, pose));
    let least: number = Infinity;
    for (const { body, cores } of a!) {
      const place: Float64Array = placement(body, pose);
      for (const [i, other] of b!.entries())
        for (const core of cores)
          for (const against of other.cores)
            if (separateCores(core, place, 0, against, places[i]!, 0, least, work, read)) least = Math.min(least, read.distance);
    }
    return {
      missing: distance - least,
      reason: least < 0 ? `enters ${relationMetres(-least)} into` : `stands ${relationMetres(least)} from`,
    };
  };
}

function placement(body: IRelationBody, pose: ILinePose): Float64Array {
  const { translation, rotation } = relationMotion(body, pose);
  const { x, y, z }: IAutoMovieVector3 = translation;
  return Float64Array.of(x, y, z, rotation.x, rotation.y, rotation.z, rotation.w);
}
