import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquineCare } from "../../animals/equine/AutoMovieArchetypeEquineCare";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { UP } from "../world-axes/UP";
import { ZERO } from "../world-axes/ZERO";
import type { IQuadrupedBar } from "./IQuadrupedBar";
import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";
import { posedQuadrupedBarrel } from "./posedQuadrupedBarrel";
import { readQuadrupedBar } from "./readQuadrupedBar";

/** Read an equid's care points. */
export function ofEquineCareArchetype(
  animal: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
): AutoMovieArchetypeEquineCare.IPoints {
  function placed(id: string): IAutoMovieModelPart {
    const part: IAutoMovieModelPart | undefined = animal.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
    if (part === undefined)
      throw new RangeError(`An equid's care points need its placed ${id}`);
    return part;
  }
  const affordances: IAutoMovieAffordance[] = [];
  function add(
    id: string,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    along: IAutoMovieVector3,
    held: number | null,
  ): void {
    affordances.push({
      id,
      kind: held === null ? "surface" : "handle",
      frame: AutoMovieArchetypeFrame.facing(point, normal, along),
      extent: null,
      ...(held === null
        ? {}
        : { grip: "power", aperture: 2 * held, symmetry: "round" }),
    });
  }

  // The barrel's flanks at the middle of the trunk, stroked backward.
  const trunk: IQuadrupedBarrelBar = posedQuadrupedBarrel(animal, "trunk");
  const middle: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
    trunk.from,
    trunk.to,
  )(0.5);
  const back: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(trunk.from, trunk.to),
  );
  for (const [id, sign] of [
    ["groomLeft", 1],
    ["groomRight", -1],
  ] as const)
    add(
      id,
      AutoMovieCoreVector3.addScaled(
        middle,
        { x: sign, y: 0, z: 0 },
        trunk.section.halfWidth,
      ),
      { x: sign, y: 0, z: 0 },
      back,
      null,
    );

  // The poll's crown, dorsal to the head capsule's axis.
  const head: IQuadrupedBar = readQuadrupedBar(placed("head"));
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(head.to, head.from),
  );
  const up: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.addScaled(UP, along, -along.y),
  );
  add(
    "poll",
    AutoMovieCoreVector3.addScaled(head.from, up, head.radius),
    up,
    { x: 1, y: 0, z: 0 },
    null,
  );

  // The headgear socket is the head's own frame at the poll, +Y along the head and +X to the left: a fitted halter's `seat` (`createHalter`) is laid on it.
  affordances.push({
    id: "headgear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(head.from, along, {
      x: 1,
      y: 0,
      z: 0,
    }),
    extent: null,
  });

  // The saddle socket is the model's own frame carried by the trunk: a saddle prop made in that frame (`EquineSaddleProp`) is laid on it.
  affordances.push({
    id: "saddle",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(ZERO),
    extent: null,
  });

  // Each hoof held round the middle of its pastern bar, a handle whose frame lies on the bar's axis with its outer side as the normal, as a handler beside the limb takes it.
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const pastern: IQuadrupedBar = readQuadrupedBar(
      placed(AutoMovieArchetypeQuadrupedBody.BONES[limb][3]),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(pastern.to, pastern.from),
    );
    const sign: number = limb.startsWith("left") ? 1 : -1;
    add(
      `${limb}Hoof`,
      AutoMovieCoreVector3.prepareLerp(pastern.from, pastern.to)(0.5),
      AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.addScaled(
          { x: sign, y: 0, z: 0 },
          axis,
          -sign * axis.x,
        ),
      ),
      axis,
      pastern.radius,
    );
  }
  return { affordances };
}
